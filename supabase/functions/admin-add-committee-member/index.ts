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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    // Validate the caller is an admin
    const { data: { user } } = await supabaseClient.auth.getUser()
    if (!user) throw new Error('Unauthorized')
    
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

    const { email, full_name, committee_name, designation, password } = await req.json()

    // Validate committee_name
    const VALID_COMMITTEES = ['technical_support', 'maintenance', 'grievance']
    if (!committee_name || !VALID_COMMITTEES.includes(committee_name)) {
      return new Response(
        JSON.stringify({ 
          error: `Invalid committee_name '${committee_name}'. Must be one of: ${VALID_COMMITTEES.join(', ')}` 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Generate random password if not provided
    const tempPassword = password || Math.random().toString(36).slice(-8)

    // Initialize Service Role client
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 1. Create Auth User
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { role: 'committee' }
    })

    if (authError) throw authError
    if (!authData.user) throw new Error("User creation failed, no user returned")

    const userId = authData.user.id

    // 2. Insert Profile
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: userId,
        role: 'committee',
        full_name: full_name || null,
        must_reset_password: true
      })

    if (profileError) {
       await supabaseAdmin.auth.admin.deleteUser(userId)
       throw profileError
    }

    // 3. Insert Committee
    const { error: committeeError } = await supabaseAdmin
      .from('committees')
      .insert({
        id: userId,
        email: email,
        committee_name: committee_name || null,
        designation: designation || null
      })

    if (committeeError) {
       await supabaseAdmin.auth.admin.deleteUser(userId)
       throw committeeError
    }

    return new Response(
      JSON.stringify({ success: true, tempPassword }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
