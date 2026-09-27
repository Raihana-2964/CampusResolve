// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // 1. Anon-key client to verify caller is admin
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    const { data: { user } } = await supabaseClient.auth.getUser()
    if (!user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // 2. Accept and validate JSON body
    const body = await req.json()
    const { name, description, email, password, icon_key } = body

    if (!name || !name.trim()) {
      throw new Error('Committee name is required')
    }
    if (!email || !email.trim()) {
      throw new Error('Email is required')
    }
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters long')
    }

    const cleanName = name.trim()
    const cleanEmail = email.trim().toLowerCase()
    const cleanDescription = (description || '').trim() || null
    const cleanIconKey = icon_key || 'building'

    // 3. Derive role_key by slugifying name
    const role_key = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')

    if (!role_key) {
      throw new Error(`Invalid committee name "${name}" — cannot generate role_key`)
    }

    // 4. Initialize Service Role client
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // a. Check if a committee with this role_key already exists
    const { data: existingComm, error: checkError } = await supabaseAdmin
      .from('committees')
      .select('id, name, role_key')
      .eq('role_key', role_key)
      .maybeSingle()

    if (checkError) {
      throw checkError
    }

    if (existingComm) {
      throw new Error(`A committee with role_key "${role_key}" already exists`)
    }

    // b. Create auth user
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password: password,
      email_confirm: true,
      user_metadata: { role: role_key }
    })

    if (authError) throw authError
    if (!authData?.user) throw new Error('User creation failed, no user returned')

    const authUser = authData.user

    // c. Insert into committees table with explicit is_active: true
    let committeeRow = null
    try {
      const { data: commData, error: commError } = await supabaseAdmin
        .from('committees')
        .insert({
          name: cleanName,
          role_key,
          email: cleanEmail,
          description: cleanDescription,
          icon_key: cleanIconKey,
          is_active: true
        })
        .select()
        .single()

      if (commError) throw commError
      committeeRow = commData
    } catch (commErr: any) {
      // Cleanup auth user on failure
      await supabaseAdmin.auth.admin.deleteUser(authUser.id)
      throw commErr
    }

    // d. Insert into profiles table
    try {
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .insert({
          id: authUser.id,
          role: role_key,
          full_name: cleanName,
          email: cleanEmail,
          description: cleanDescription
        })

      if (profileError) throw profileError
    } catch (profErr: any) {
      // Cleanup both auth user and committee row on failure
      if (committeeRow?.id) {
        await supabaseAdmin.from('committees').delete().eq('id', committeeRow.id)
      }
      await supabaseAdmin.auth.admin.deleteUser(authUser.id)
      throw profErr
    }

    // 5. Return created committee object and login_email
    return new Response(
      JSON.stringify({
        success: true,
        committee: committeeRow,
        login_email: cleanEmail
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    )

  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    )
  }
})
