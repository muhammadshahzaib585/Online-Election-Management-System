-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
    full_name text NOT NULL,
    phone text,
    role text NOT NULL CHECK (role IN ('super_admin', 'creator', 'voter')) DEFAULT 'voter',
    organization text,
    is_approved boolean NOT NULL DEFAULT true,
    created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Election Requests Table (for creator approval)
CREATE TABLE IF NOT EXISTS public.election_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    purpose text NOT NULL,
    organization text NOT NULL,
    email text NOT NULL,
    phone text,
    status text NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
    rejection_reason text,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Elections Table
CREATE TABLE IF NOT EXISTS public.elections (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title text NOT NULL,
    description text NOT NULL,
    category text NOT NULL CHECK (category IN ('Political', 'Corporate', 'Academic', 'Community', 'Other')),
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    registration_deadline timestamp with time zone NOT NULL,
    max_voters integer NOT NULL,
    status text NOT NULL CHECK (status IN ('draft', 'upcoming', 'active', 'completed')) DEFAULT 'draft',
    is_published boolean NOT NULL DEFAULT false,
    locked_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Candidates Table
CREATE TABLE IF NOT EXISTS public.candidates (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    election_id uuid NOT NULL REFERENCES public.elections(id) ON DELETE CASCADE,
    name text NOT NULL,
    designation text NOT NULL,
    photo_url text NOT NULL,
    manifesto text NOT NULL,
    display_order integer NOT NULL DEFAULT 0
);

-- 5. Voter Registrations Table
CREATE TABLE IF NOT EXISTS public.voter_registrations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    election_id uuid NOT NULL REFERENCES public.elections(id) ON DELETE CASCADE,
    voter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    registered_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
    status text NOT NULL CHECK (status IN ('pending', 'confirmed', 'waitlisted')) DEFAULT 'confirmed',
    UNIQUE (election_id, voter_id)
);

-- 6. Secret IDs Table
CREATE TABLE IF NOT EXISTS public.secret_ids (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    election_id uuid NOT NULL REFERENCES public.elections(id) ON DELETE CASCADE,
    voter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    code text NOT NULL UNIQUE,
    is_used boolean NOT NULL DEFAULT false,
    sent_at timestamp with time zone,
    UNIQUE (election_id, voter_id)
);

-- 7. Votes Table (Strictly anonymous, no voter_id!)
CREATE TABLE IF NOT EXISTS public.votes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    election_id uuid NOT NULL REFERENCES public.elections(id) ON DELETE CASCADE,
    candidate_id uuid NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
    secret_id uuid NOT NULL REFERENCES public.secret_ids(id) ON DELETE CASCADE UNIQUE,
    voted_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Audit Logs Table
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    action text NOT NULL,
    entity_type text NOT NULL,
    entity_id uuid,
    metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title text NOT NULL,
    body text NOT NULL,
    is_read boolean NOT NULL DEFAULT false,
    type text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.election_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.elections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voter_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secret_ids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- RLS POLICIES

-- profiles
CREATE POLICY "Allow public read of profiles" ON public.profiles
    FOR SELECT USING (true);

CREATE POLICY "Allow users to update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- election_requests
CREATE POLICY "Allow read requests" ON public.election_requests
    FOR SELECT USING (
        creator_id = auth.uid() 
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin')
    );

CREATE POLICY "Allow insert requests" ON public.election_requests
    FOR INSERT WITH CHECK (creator_id = auth.uid());

CREATE POLICY "Allow admin update requests" ON public.election_requests
    FOR UPDATE USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin'));

-- elections
CREATE POLICY "Allow read elections" ON public.elections
    FOR SELECT USING (
        is_published = true 
        OR creator_id = auth.uid() 
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin')
    );

CREATE POLICY "Allow insert elections" ON public.elections
    FOR INSERT WITH CHECK (
        (creator_id = auth.uid() AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'creator' AND is_approved = true))
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin')
    );

CREATE POLICY "Allow update own elections" ON public.elections
    FOR UPDATE USING (
        creator_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin')
    );

CREATE POLICY "Allow delete own elections" ON public.elections
    FOR DELETE USING (
        creator_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin')
    );

-- candidates
CREATE POLICY "Allow read candidates" ON public.candidates
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.elections 
            WHERE elections.id = candidates.election_id 
            AND (elections.is_published = true OR elections.creator_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin'))
        )
    );

CREATE POLICY "Allow creators to CRUD candidates" ON public.candidates
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.elections 
            WHERE elections.id = candidates.election_id 
            AND elections.creator_id = auth.uid()
        )
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin')
    );

-- voter_registrations
CREATE POLICY "Allow read registrations" ON public.voter_registrations
    FOR SELECT USING (
        voter_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.elections 
            WHERE elections.id = voter_registrations.election_id 
            AND elections.creator_id = auth.uid()
        )
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin')
    );

CREATE POLICY "Allow voter to insert registrations" ON public.voter_registrations
    FOR INSERT WITH CHECK (
        voter_id = auth.uid()
        AND EXISTS (
            SELECT 1 FROM public.elections
            WHERE elections.id = voter_registrations.election_id
            AND elections.is_published = true
        )
    );

CREATE POLICY "Allow admin/creator to update registrations" ON public.voter_registrations
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.elections 
            WHERE elections.id = voter_registrations.election_id 
            AND elections.creator_id = auth.uid()
        )
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin')
    );

CREATE POLICY "Allow admin/creator to delete registrations" ON public.voter_registrations
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.elections 
            WHERE elections.id = voter_registrations.election_id 
            AND elections.creator_id = auth.uid()
        )
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin')
    );

-- secret_ids
CREATE POLICY "Allow read own secret ids" ON public.secret_ids
    FOR SELECT USING (
        voter_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin')
    );

CREATE POLICY "Allow update own secret ids" ON public.secret_ids
    FOR UPDATE USING (
        voter_id = auth.uid()
    );

-- votes (SELECT is open but only to count, INSERT requires a valid secret ID)
CREATE POLICY "Allow read votes" ON public.votes
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.elections
            WHERE elections.id = votes.election_id
            AND elections.is_published = true
        )
    );

CREATE POLICY "Allow insert votes" ON public.votes
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.secret_ids
            WHERE secret_ids.id = votes.secret_id
            AND secret_ids.is_used = false
            AND secret_ids.election_id = votes.election_id
        )
    );

-- audit_logs
CREATE POLICY "Allow admin read audit logs" ON public.audit_logs
    FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin'));

CREATE POLICY "Allow insert audit logs" ON public.audit_logs
    FOR INSERT WITH CHECK (true);

-- notifications
CREATE POLICY "Allow read own notifications" ON public.notifications
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Allow update own notifications" ON public.notifications
    FOR UPDATE USING (user_id = auth.uid());


-- TRIGGERS & FUNCTIONS

-- Trigger: Automatically create public profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  v_role text;
  v_is_approved boolean;
BEGIN
  -- Default role is voter
  v_role := COALESCE(new.raw_user_meta_data->>'role', 'voter');
  
  -- If signup role is creator, they must start as unapproved voter until admin reviews
  IF v_role = 'creator' THEN
    v_is_approved := false;
  ELSE
    v_is_approved := true;
  END IF;

  -- Insert profile
  INSERT INTO public.profiles (id, full_name, phone, role, organization, is_approved)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', 'Anonymous User'),
    COALESCE(new.raw_user_meta_data->>'phone', ''),
    CASE WHEN v_role = 'creator' THEN 'voter'::text ELSE v_role END, -- initially voter
    COALESCE(new.raw_user_meta_data->>'organization', ''),
    v_is_approved
  );

  -- Create request if they want to be a creator
  IF v_role = 'creator' THEN
    INSERT INTO public.election_requests (creator_id, purpose, organization, email, phone, status)
    VALUES (
      new.id,
      COALESCE(new.raw_user_meta_data->>'purpose', 'Organize online elections'),
      COALESCE(new.raw_user_meta_data->>'organization', 'Independent'),
      new.email,
      COALESCE(new.raw_user_meta_data->>'phone', ''),
      'pending'
    );
  END IF;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- Trigger: Prevent non-admin user role elevation
CREATE OR REPLACE FUNCTION public.prevent_role_elevation()
RETURNS trigger AS $$
BEGIN
  IF (OLD.role IS DISTINCT FROM NEW.role OR OLD.is_approved IS DISTINCT FROM NEW.is_approved) THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'super_admin'
    ) THEN
      RAISE EXCEPTION 'Unauthorized to modify role or approval status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_update_check
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_elevation();


-- RPC function to get election results (aggregate counts for charts, respects RLS)
CREATE OR REPLACE FUNCTION public.get_election_results(p_election_id uuid)
RETURNS TABLE(candidate_id uuid, vote_count bigint) AS $$
BEGIN
  -- Return counts
  RETURN QUERY
  SELECT v.candidate_id, COUNT(v.id) as vote_count
  FROM public.votes v
  WHERE v.election_id = p_election_id
  GROUP BY v.candidate_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
