import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface GrievanceUpdate {
  id: string;
  status: string;
  note: string;
  createdAt: string;
}

export interface Grievance {
  id: string;
  ticketCode: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  submitterName: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  updates: GrievanceUpdate[];
}

export interface GrievanceStats {
  total: number;
  open: number;
  resolved: number;
  rejected: number;
}

export async function trackGrievance(ticketCode: string): Promise<Grievance | null> {
  const { data, error } = await supabase.rpc('track_grievance', {
    p_ticket_code: ticketCode.trim(),
  });
  if (error) throw error;
  return (data as Grievance | null) ?? null;
}

export async function grievanceStats(): Promise<GrievanceStats> {
  const { data, error } = await supabase.rpc('grievance_stats');
  if (error) throw error;
  return data as GrievanceStats;
}

export async function verifyStaffPasscode(passcode: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('verify_staff_passcode', {
    p_passcode: passcode,
  });
  if (error) throw error;
  return data === true;
}

export async function addGrievanceUpdate(
  ticketCode: string,
  status: string,
  note: string,
  passcode: string
): Promise<void> {
  const { data, error } = await supabase.rpc('add_grievance_update', {
    p_ticket_code: ticketCode,
    p_status: status,
    p_note: note,
    p_passcode: passcode,
  });
  if (error) throw error;
  void data;
}

export interface SubmitInput {
  title: string;
  description: string;
  category: string;
  priority: string;
  submitterName: string;
  submitterEmail: string;
}

export async function submitGrievance(input: SubmitInput): Promise<string> {
  const ticketCode = 'GRV-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const { error } = await supabase.from('grievances').insert({
    ticket_code: ticketCode,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    priority: input.priority,
    submitter_name: input.submitterName.trim(),
    submitter_email: input.submitterEmail.trim(),
  });
  if (error) throw error;
  return ticketCode;
}
