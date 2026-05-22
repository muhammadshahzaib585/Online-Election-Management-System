import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if we should run in demo mode (when keys are missing or are defaults)
export const isDemoMode = 
  !supabaseUrl || 
  !supabaseAnonKey || 
  supabaseUrl.includes('your-project-id') || 
  supabaseAnonKey.includes('your-supabase-anon-key');

// Real Supabase Client (if keys are available)
const realSupabase = !isDemoMode 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

// Helper to generate UUIDs for demo mode
const uuid = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

// Seed Data for Local Storage Demo Mode
const initDemoDb = () => {
  if (localStorage.getItem('demo_initialized')) return;

  const users: any[] = [];
  const profiles: any[] = [];
  const electionRequests: any[] = [];
  const elections: any[] = [];
  const candidates: any[] = [];
  const voterRegistrations: any[] = [];
  const secretIds: any[] = [];
  const votes: any[] = [];
  const auditLogs: any[] = [];
  const notifications: any[] = [];

  // 1. Seed Super Admin
  const adminId = 'admin-uuid-1111';
  users.push({ id: adminId, email: 'admin@election.gov', password: 'adminpassword' });
  profiles.push({
    id: adminId,
    full_name: 'System Super Admin',
    phone: '+15550100',
    role: 'super_admin',
    organization: 'Election Commission',
    is_approved: true,
    created_at: new Date().toISOString()
  });

  // 2. Seed Election Creator
  const creatorId = 'creator-uuid-2222';
  users.push({ id: creatorId, email: 'creator@election.gov', password: 'creatorpassword' });
  profiles.push({
    id: creatorId,
    full_name: 'Dr. Evelyn Carter',
    phone: '+15550200',
    role: 'creator',
    organization: 'Apex University',
    is_approved: true,
    created_at: new Date().toISOString()
  });

  // 3. Seed Voters
  const voterId1 = 'voter-uuid-3333';
  const voterId2 = 'voter-uuid-4444';
  users.push({ id: voterId1, email: 'voter1@election.gov', password: 'voterpassword' });
  profiles.push({
    id: voterId1,
    full_name: 'Alice Johnson',
    phone: '+15550301',
    role: 'voter',
    organization: 'Apex University',
    is_approved: true,
    created_at: new Date().toISOString()
  });
  users.push({ id: voterId2, email: 'voter2@election.gov', password: 'voterpassword' });
  profiles.push({
    id: voterId2,
    full_name: 'Bob Smith',
    phone: '+15550302',
    role: 'voter',
    organization: 'Apex University',
    is_approved: true,
    created_at: new Date().toISOString()
  });

  // 4. Seed Elections
  const activeElectionId = 'elec-active-0001';
  const upcomingElectionId = 'elec-upcoming-0002';
  const completedElectionId = 'elec-completed-0003';

  elections.push({
    id: activeElectionId,
    creator_id: creatorId,
    title: 'Apex Student Council Presidential Election 2026',
    description: 'Annual election for the Apex University Student Council President. Vetted candidates present their manifestos for academic, cultural, and facility improvements.',
    category: 'Academic',
    start_time: new Date(Date.now() - 3600000 * 2).toISOString(), // started 2h ago
    end_time: new Date(Date.now() + 3600000 * 24).toISOString(),   // ends in 24h
    registration_deadline: new Date(Date.now() - 3600000 * 4).toISOString(), // registration closed
    max_voters: 250,
    status: 'active',
    is_published: true,
    locked_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    created_at: new Date(Date.now() - 3600000 * 48).toISOString()
  });

  elections.push({
    id: upcomingElectionId,
    creator_id: creatorId,
    title: 'Apex Tech Club Board Election',
    description: 'Election for President, Vice-President and Treasurer of the Tech Club for the upcoming academic session.',
    category: 'Academic',
    start_time: new Date(Date.now() + 3600000 * 48).toISOString(), // starts in 48h
    end_time: new Date(Date.now() + 3600000 * 72).toISOString(),
    registration_deadline: new Date(Date.now() + 3600000 * 24).toISOString(), // registration deadline in 24h
    max_voters: 100,
    status: 'upcoming',
    is_published: true,
    locked_at: null,
    created_at: new Date().toISOString()
  });

  elections.push({
    id: completedElectionId,
    creator_id: creatorId,
    title: 'Apex Alumni Association Board Vote',
    description: 'Formal poll to select the new Board of Directors of the Apex University Alumni Association.',
    category: 'Academic',
    start_time: new Date(Date.now() - 3600000 * 96).toISOString(),
    end_time: new Date(Date.now() - 3600000 * 48).toISOString(),
    registration_deadline: new Date(Date.now() - 3600000 * 120).toISOString(),
    max_voters: 150,
    status: 'completed',
    is_published: true,
    locked_at: new Date(Date.now() - 3600000 * 120).toISOString(),
    created_at: new Date(Date.now() - 3600000 * 150).toISOString()
  });

  // 5. Seed Candidates
  // For Active Election
  const candActive1 = 'cand-act-1';
  const candActive2 = 'cand-act-2';
  candidates.push({
    id: candActive1,
    election_id: activeElectionId,
    name: 'Sarah Connor',
    designation: 'Majoring in Cyber Security',
    photo_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200&h=200',
    manifesto: 'I promise to establish modern innovation labs, expand high-speed Wi-Fi across the university campus, and organize quarterly tech hackathons with industrial sponsorships.',
    display_order: 1
  });
  candidates.push({
    id: candActive2,
    election_id: activeElectionId,
    name: 'Marcus Wright',
    designation: 'Majoring in Mechanical Engineering',
    photo_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200&h=200',
    manifesto: 'My manifesto focuses on sustainable campus commuting, solar power installations, expanding gym hours, and introducing modern workshop facilities for engineers.',
    display_order: 2
  });

  // For Upcoming Election
  candidates.push({
    id: 'cand-up-1',
    election_id: upcomingElectionId,
    name: 'Linus Torvalds Jr.',
    designation: 'Lead Software Architect',
    photo_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200&h=200',
    manifesto: 'Migrating club infrastructure to Linux server, establishing open-source contribution bootcamps, and providing cloud resources for students.',
    display_order: 1
  });
  candidates.push({
    id: 'cand-up-2',
    election_id: upcomingElectionId,
    name: 'Ada Lovelace III',
    designation: 'AI & Data Science Enthusiast',
    photo_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200&h=200',
    manifesto: 'Expanding machine learning courses, starting AI study circles, and launching mentoring schemes for girls in tech.',
    display_order: 2
  });

  // For Completed Election
  const candComp1 = 'cand-comp-1';
  const candComp2 = 'cand-comp-2';
  candidates.push({
    id: candComp1,
    election_id: completedElectionId,
    name: 'Evelyn Miller',
    designation: 'Ex-CEO TechCorp, Alumni 2012',
    photo_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200&h=200',
    manifesto: 'Creating a $1M alumni endowment fund for startup seed grants and establishing industry networking portals.',
    display_order: 1
  });
  candidates.push({
    id: candComp2,
    election_id: completedElectionId,
    name: 'Thomas Anderson',
    designation: 'Software Consultant, Alumni 2010',
    photo_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200&h=200',
    manifesto: 'Improving lifelong mentorship schemes, linking internships, and establishing alumni-student code pairing sessions.',
    display_order: 2
  });

  // 6. Seed Registrations
  voterRegistrations.push({
    id: 'reg-001',
    election_id: activeElectionId,
    voter_id: voterId1,
    registered_at: new Date().toISOString(),
    status: 'confirmed'
  });
  voterRegistrations.push({
    id: 'reg-002',
    election_id: activeElectionId,
    voter_id: voterId2,
    registered_at: new Date().toISOString(),
    status: 'confirmed'
  });

  // 7. Seed Secret IDs (for active election)
  const secretIdVoter1 = 'POLL-A-0001';
  const secretIdVoter2 = 'POLL-A-0002';
  secretIds.push({
    id: 'sec-001',
    election_id: activeElectionId,
    voter_id: voterId1,
    code: secretIdVoter1,
    is_used: false,
    sent_at: new Date().toISOString()
  });
  secretIds.push({
    id: 'sec-002',
    election_id: activeElectionId,
    voter_id: voterId2,
    code: secretIdVoter2,
    is_used: true,
    sent_at: new Date().toISOString()
  });

  // 8. Seed Votes (Voter 2 has voted for Candidate 1)
  votes.push({
    id: 'vote-001',
    election_id: activeElectionId,
    candidate_id: candActive1,
    secret_id: 'sec-002',
    voted_at: new Date().toISOString()
  });

  // Completed election votes (100 total votes, candComp1: 65, candComp2: 35)
  // We can mock this by seeding voters and secret ids, but since votes are anonymous,
  // we can just seed the votes direct!
  for (let i = 0; i < 65; i++) {
    votes.push({
      id: `vote-comp-1-${i}`,
      election_id: completedElectionId,
      candidate_id: candComp1,
      secret_id: `sec-comp-1-${i}`,
      voted_at: new Date().toISOString()
    });
  }
  for (let i = 0; i < 35; i++) {
    votes.push({
      id: `vote-comp-2-${i}`,
      election_id: completedElectionId,
      candidate_id: candComp2,
      secret_id: `sec-comp-2-${i}`,
      voted_at: new Date().toISOString()
    });
  }

  // 9. Audit Logs
  auditLogs.push({
    id: 'audit-1',
    actor_id: adminId,
    action: 'request_approved',
    entity_type: 'election_requests',
    entity_id: 'req-001',
    metadata: { creator_email: 'creator@election.gov' },
    created_at: new Date(Date.now() - 3600000 * 200).toISOString()
  });
  auditLogs.push({
    id: 'audit-2',
    actor_id: creatorId,
    action: 'election_created',
    entity_type: 'elections',
    entity_id: activeElectionId,
    metadata: { title: 'Apex Student Council Presidential Election 2026' },
    created_at: new Date(Date.now() - 3600000 * 48).toISOString()
  });
  auditLogs.push({
    id: 'audit-3',
    actor_id: creatorId,
    action: 'voter_list_locked',
    entity_type: 'elections',
    entity_id: activeElectionId,
    metadata: { title: 'Apex Student Council Presidential Election 2026' },
    created_at: new Date(Date.now() - 3600000 * 4).toISOString()
  });
  auditLogs.push({
    id: 'audit-4',
    actor_id: null,
    action: 'vote_cast',
    entity_type: 'votes',
    entity_id: 'vote-001',
    metadata: { election_id: activeElectionId },
    created_at: new Date(Date.now() - 3600000).toISOString()
  });

  // Write to LocalStorage
  localStorage.setItem('demo_users', JSON.stringify(users));
  localStorage.setItem('demo_profiles', JSON.stringify(profiles));
  localStorage.setItem('demo_election_requests', JSON.stringify(electionRequests));
  localStorage.setItem('demo_elections', JSON.stringify(elections));
  localStorage.setItem('demo_candidates', JSON.stringify(candidates));
  localStorage.setItem('demo_voter_registrations', JSON.stringify(voterRegistrations));
  localStorage.setItem('demo_secret_ids', JSON.stringify(secretIds));
  localStorage.setItem('demo_votes', JSON.stringify(votes));
  localStorage.setItem('demo_audit_logs', JSON.stringify(auditLogs));
  localStorage.setItem('demo_notifications', JSON.stringify(notifications));
  localStorage.setItem('demo_initialized', 'true');
};

if (isDemoMode) {
  initDemoDb();
}

// Mock Database Interface
class DemoDatabase {
  private getTable(name: string): any[] {
    const data = localStorage.getItem(`demo_${name}`);
    return data ? JSON.parse(data) : [];
  }

  private saveTable(name: string, data: any[]) {
    localStorage.setItem(`demo_${name}`, JSON.stringify(data));
  }

  async query(table: string, options: {
    filters?: Array<{ column: string; value: any; operator: string }>;
    orders?: Array<{ column: string; ascending: boolean }>;
    single?: boolean;
    limit?: number;
  } = {}) {
    let list = this.getTable(table);

    // Apply filters
    if (options.filters) {
      for (const filter of options.filters) {
        list = list.filter(item => {
          const val = item[filter.column];
          if (filter.operator === 'eq') return val === filter.value;
          if (filter.operator === 'in') return Array.isArray(filter.value) && filter.value.includes(val);
          return true;
        });
      }
    }

    // Apply orders
    if (options.orders) {
      for (const order of options.orders) {
        list.sort((a, b) => {
          const valA = a[order.column];
          const valB = b[order.column];
          if (valA < valB) return order.ascending ? -1 : 1;
          if (valA > valB) return order.ascending ? 1 : -1;
          return 0;
        });
      }
    }

    // Apply limit
    if (options.limit) {
      list = list.slice(0, options.limit);
    }

    if (options.single) {
      return { data: list[0] || null, error: list[0] ? null : { message: 'Row not found' } };
    }

    return { data: list, error: null };
  }

  async insert(table: string, payload: any) {
    const list = this.getTable(table);
    const records = Array.isArray(payload) ? payload : [payload];
    const inserted: any[] = [];

    for (const rec of records) {
      const newRec = { id: uuid(), ...rec, created_at: new Date().toISOString() };
      list.push(newRec);
      inserted.push(newRec);
    }

    this.saveTable(table, list);
    return { data: Array.isArray(payload) ? inserted : inserted[0], error: null };
  }

  async update(table: string, payload: any, column: string, value: any) {
    const list = this.getTable(table);
    let updatedCount = 0;
    const updatedRows: any[] = [];

    const newList = list.map(item => {
      if (item[column] === value) {
        updatedCount++;
        const updated = { ...item, ...payload };
        updatedRows.push(updated);
        return updated;
      }
      return item;
    });

    this.saveTable(table, newList);
    return { data: updatedRows, error: null };
  }

  async delete(table: string, column: string, value: any) {
    const list = this.getTable(table);
    const filtered = list.filter(item => item[column] !== value);
    this.saveTable(table, filtered);
    return { data: null, error: null };
  }
}

const demoDb = new DemoDatabase();

// Mock Supabase Auth Client
const demoAuth = {
  async signUp({ email, password, options }: any) {
    const users = JSON.parse(localStorage.getItem('demo_users') || '[]');
    if (users.find((u: any) => u.email === email)) {
      return { data: { user: null }, error: { message: 'User already exists' } };
    }
    const newUserId = uuid();
    users.push({ id: newUserId, email, password });
    localStorage.setItem('demo_users', JSON.stringify(users));

    const role = options?.data?.role || 'voter';
    const isApproved = role !== 'creator';

    // Add profile
    const profiles = JSON.parse(localStorage.getItem('demo_profiles') || '[]');
    const newProfile = {
      id: newUserId,
      full_name: options?.data?.full_name || 'Anonymous User',
      phone: options?.data?.phone || '',
      role: role === 'creator' ? 'voter' : role, // Initially voter until approved
      organization: options?.data?.organization || '',
      is_approved: isApproved,
      created_at: new Date().toISOString()
    };
    profiles.push(newProfile);
    localStorage.setItem('demo_profiles', JSON.stringify(profiles));

    // If creator, create request
    if (role === 'creator') {
      const requests = JSON.parse(localStorage.getItem('demo_election_requests') || '[]');
      requests.push({
        id: uuid(),
        creator_id: newUserId,
        purpose: options?.data?.purpose || 'Organize polls',
        organization: options?.data?.organization || 'Independent',
        email,
        phone: options?.data?.phone || '',
        status: 'pending',
        created_at: new Date().toISOString()
      });
      localStorage.setItem('demo_election_requests', JSON.stringify(requests));
    }

    // Auto set session for mock
    const session = { access_token: 'mock-token', user: { id: newUserId, email, user_metadata: options?.data } };
    localStorage.setItem('demo_session', JSON.stringify(session));

    return { data: { user: session.user, session }, error: null };
  },

  async signInWithPassword({ email, password }: any) {
    const users = JSON.parse(localStorage.getItem('demo_users') || '[]');
    const user = users.find((u: any) => u.email === email && u.password === password);
    if (!user) {
      return { data: { session: null }, error: { message: 'Invalid credentials' } };
    }

    const profiles = JSON.parse(localStorage.getItem('demo_profiles') || '[]');
    const profile = profiles.find((p: any) => p.id === user.id);

    const session = {
      access_token: 'mock-token',
      user: {
        id: user.id,
        email: user.email,
        user_metadata: {
          full_name: profile?.full_name,
          role: profile?.role,
          is_approved: profile?.is_approved
        }
      }
    };
    localStorage.setItem('demo_session', JSON.stringify(session));
    return { data: { session, user: session.user }, error: null };
  },

  async signOut() {
    localStorage.removeItem('demo_session');
    return { error: null };
  },

  async getSession() {
    const sess = localStorage.getItem('demo_session');
    return { data: { session: sess ? JSON.parse(sess) : null }, error: null };
  },

  async getUser() {
    const sess = localStorage.getItem('demo_session');
    if (!sess) return { data: { user: null }, error: null };
    const sessionObj = JSON.parse(sess);
    return { data: { user: sessionObj.user }, error: null };
  },

  onAuthStateChange(callback: any) {
    // Basic mock subscription
    const handleStorageChange = () => {
      const sess = localStorage.getItem('demo_session');
      const parsed = sess ? JSON.parse(sess) : null;
      callback(parsed ? 'SIGNED_IN' : 'SIGNED_OUT', parsed);
    };
    window.addEventListener('storage', handleStorageChange);
    // Execute immediately
    const sess = localStorage.getItem('demo_session');
    const parsed = sess ? JSON.parse(sess) : null;
    callback(parsed ? 'SIGNED_IN' : 'SIGNED_OUT', parsed);

    return {
      data: {
        subscription: {
          unsubscribe() {
            window.removeEventListener('storage', handleStorageChange);
          }
        }
      }
    };
  }
};

// Builder Pattern to Mimic Supabase Query Client
class MockQueryBuilder {
  private filters: any[] = [];
  private orders: any[] = [];
  private isSingle = false;
  private limitCount?: number;
  private isUpdate = false;
  private updatePayload: any = null;
  private isDelete = false;
  private isInsert = false;
  private insertPayload: any = null;

  constructor(private table: string) {}

  select(columns?: string) {
    return this;
  }

  eq(column: string, value: any) {
    this.filters.push({ column, value, operator: 'eq' });
    return this;
  }

  in(column: string, value: any[]) {
    this.filters.push({ column, value, operator: 'in' });
    return this;
  }

  order(column: string, { ascending = true } = {}) {
    this.orders.push({ column, ascending });
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  limit(count: number) {
    this.limitCount = count;
    return this;
  }

  // Terminal actions
  async then(resolve: any) {
    if (this.isInsert) {
      const result = await demoDb.insert(this.table, this.insertPayload);
      resolve(result);
      return;
    }

    if (this.isUpdate) {
      const matchFilter = this.filters.find(f => f.operator === 'eq');
      if (!matchFilter) {
        resolve({ data: null, error: { message: 'Update requires a filter' } });
        return;
      }
      const result = await demoDb.update(this.table, this.updatePayload, matchFilter.column, matchFilter.value);
      resolve(result);
      return;
    }

    if (this.isDelete) {
      const matchFilter = this.filters.find(f => f.operator === 'eq');
      if (!matchFilter) {
        resolve({ data: null, error: { message: 'Delete requires a filter' } });
        return;
      }
      const result = await demoDb.delete(this.table, matchFilter.column, matchFilter.value);
      resolve(result);
      return;
    }

    const result = await demoDb.query(this.table, {
      filters: this.filters,
      orders: this.orders,
      single: this.isSingle,
      limit: this.limitCount
    });
    resolve(result);
  }

  insert(payload: any) {
    this.isInsert = true;
    this.insertPayload = payload;
    return this;
  }

  update(payload: any) {
    this.isUpdate = true;
    this.updatePayload = payload;
    return this;
  }

  delete() {
    this.isDelete = true;
    return this;
  }
}

// Exported client
export const supabase = isDemoMode ? ({
  auth: demoAuth,
  from(table: string) {
    return new MockQueryBuilder(table);
  },
  rpc(functionName: string, params: any) {
    // Custom Mock RPC handlers
    if (functionName === 'get_election_results') {
      const electionId = params?.p_election_id;
      const votesList = JSON.parse(localStorage.getItem('demo_votes') || '[]');
      const filteredVotes = votesList.filter((v: any) => v.election_id === electionId);
      
      const countsMap: { [key: string]: number } = {};
      for (const vote of filteredVotes) {
        countsMap[vote.candidate_id] = (countsMap[vote.candidate_id] || 0) + 1;
      }

      const results = Object.keys(countsMap).map(candidate_id => ({
        candidate_id,
        vote_count: countsMap[candidate_id]
      }));

      return {
        then(resolve: any) {
          resolve({ data: results, error: null });
        }
      };
    }
    return {
      then(resolve: any) {
        resolve({ data: [], error: null });
      }
    };
  },
  channel(name: string) {
    // Mock Realtime channel subscription
    return {
      on(event: string, filter: any, callback: any) {
        // Just mock it
        return this;
      },
      subscribe() {
        return this;
      },
      unsubscribe() {
        return this;
      }
    };
  }
} as any) : realSupabase!;
