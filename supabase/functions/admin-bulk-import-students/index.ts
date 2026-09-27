// @ts-nocheck 
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Students log in with just their USN. Supabase Auth still needs an email
// under the hood, so we generate one deterministically from the USN.
// This is NEVER shown to the student and NEVER used to contact them —
// it's purely an internal login handle.
const LOGIN_DOMAIN = 'campusresolve.local'

function buildLoginEmail(usn: string) {
  return `${usn.trim().toLowerCase()}@${LOGIN_DOMAIN}`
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

        // Clean and validate USN
        const cleanUsn = (usn || '').trim().toUpperCase()
        if (cleanUsn.length < 6) {
          throw new Error(`USN "${usn}" is invalid (must be at least 6 characters)`)
        }

        const cleanEmail = (email || '').trim().toLowerCase() || null // real contact email, optional
        const loginEmail = buildLoginEmail(cleanUsn)

        // 1. Create Auth User — login email is USN-derived, password is the raw USN
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: loginEmail,
          password: cleanUsn,
          email_confirm: true,
          user_metadata: { role: 'student', usn: cleanUsn }
        })

        if (authError) throw authError
        if (!authData.user) throw new Error("User creation failed, no user returned")

        const userId = authData.user.id

        // 2. Insert Profile — no more forced password reset
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .insert({
            id: userId,
            role: 'student',
            full_name: full_name || null,
          })

        if (profileError) {
          // Cleanup auth user if profile fails
          await supabaseAdmin.auth.admin.deleteUser(userId)
          throw profileError
        }

        // 3. Insert Student — real email stored here for contact, not login.
        // students.name is NOT NULL, so fall back to the USN if full_name
        // wasn't provided in the CSV rather than failing the whole row.
        const { error: studentError } = await supabaseAdmin
          .from('students')
          .insert({
            id: userId,
            usn: cleanUsn,
            name: full_name || cleanUsn,
            email: cleanEmail,
            department: department || null,
            year_of_study: year_of_study || null,
            batch: batch || null
          })

        if (studentError) {
          // Cleanup if student fails
          await supabaseAdmin.auth.admin.deleteUser(userId)
          throw studentError
        }

        // id is included so the admin dashboard can offer a precise "Undo" —
        // deleting these exact accounts, not just anything matching the USN
        // (USNs could in principle be reused after a student is removed).
        success.push({ id: userId, usn: cleanUsn, login_email: loginEmail })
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