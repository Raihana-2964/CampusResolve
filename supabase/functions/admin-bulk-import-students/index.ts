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

    const { students } = await req.json()

    // Initialize Service Role client to bypass RLS for creation
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const success = []
    const failed = []

    for (const student of students) {
      try {
        const { usn, email, department, year_of_study, batch, full_name } = student
        
        // 1. Create Auth User
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: email,
          password: usn,
          email_confirm: true,
          user_metadata: { role: 'student' }
        })

        if (authError) throw authError
        if (!authData.user) throw new Error("User creation failed, no user returned")

        const userId = authData.user.id

        // 2. Insert Profile
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .insert({
            id: userId,
            role: 'student',
            full_name: full_name || null,
            must_reset_password: true
          })

        if (profileError) {
           // Cleanup auth user if profile fails
           await supabaseAdmin.auth.admin.deleteUser(userId)
           throw profileError
        }

        // 3. Insert Student
        const { error: studentError } = await supabaseAdmin
          .from('students')
          .insert({
            id: userId,
            usn: usn,
            email: email,
            department: department || null,
            year_of_study: year_of_study || null,
            batch: batch || null
          })

        if (studentError) {
           // Cleanup if student fails
           await supabaseAdmin.auth.admin.deleteUser(userId)
           throw studentError
        }

        success.push({ usn, email })
      } catch (err: any) {
        failed.push({ row: student, reason: err.message })
      }
    }

    return new Response(
      JSON.stringify({ success, failed }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
