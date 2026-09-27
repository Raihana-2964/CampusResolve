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
        const supabaseClient = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_ANON_KEY') ?? '',
            { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
        )

        // Validate the caller is an admin — same check as the import function.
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

        // ids = the exact auth user ids returned by admin-bulk-import-students'
        // `success` array for the import the admin wants to undo.
        const { ids } = await req.json()

        if (!Array.isArray(ids) || ids.length === 0) {
            return new Response(JSON.stringify({ error: 'No ids provided to undo.' }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        const supabaseAdmin = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )

        const success = []
        const failed = []

        for (const id of ids) {
            try {
                // Delete the student row and profile row first — if either of these
                // has a foreign key back to auth.users, deleting the auth user first
                // could fail or cascade unexpectedly, so we clean up our own tables
                // ourselves rather than relying on cascade behavior.
                const { error: studentError } = await supabaseAdmin
                    .from('students')
                    .delete()
                    .eq('id', id)
                if (studentError) throw studentError

                const { error: profileError } = await supabaseAdmin
                    .from('profiles')
                    .delete()
                    .eq('id', id)
                if (profileError) throw profileError

                // Finally remove the login account itself.
                const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(id)
                if (authError) throw authError

                success.push({ id })
            } catch (err: any) {
                failed.push({ id, reason: err.message })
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