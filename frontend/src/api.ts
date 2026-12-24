import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api' });

export type PlantState = 'sprout' | 'bud' | 'bloom' | 'thirsty' | 'dormant';
export type Direction = 'in' | 'out' | 'note';
export type ItemKind = 'question' | 'promise' | 'topic';

export interface PersonSummary {
  id: number;
  name: string;
  circle?: string | null;
  location?: string | null;
  birthday?: string | null;
  likes?: string | null;
  note?: string | null;
  archived: boolean;
  plant_state: PlantState;
  days_since_last: number | null;
  days_to_birthday: number | null;
  last_direction: Direction | null;
  last_exchange_direction: 'in' | 'out' | null;
  days_since_last_exchange: number | null;
  first_open_question: string | null;
  entry_count: number;
  open_questions: number;
}

export interface Entry {
  id: number;
  direction: Direction;
  date: string;
  summary?: string | null;
  raw_text?: string | null;
}

export interface FollowUp {
  id: number;
  kind: ItemKind;
  text: string;
  done: boolean;
  entry_id?: number | null;
  resolved_by_entry_id?: number | null;
}

export interface PersonDetail extends PersonSummary {
  entries: Entry[];
  items: FollowUp[];
}

export interface TodayItem {
  kind: 'water' | 'sprout' | 'birthday' | 'waiting' | 'dormant';
  person_id: number;
  person_name: string;
  title: string;
  detail?: string | null;
  tag?: string | null;
}

export interface Garden {
  people: PersonSummary[];
  today: TodayItem[];
  ai_available: boolean;
}

export type PersonInput = Pick<PersonSummary, 'name'> &
  Partial<Pick<PersonSummary, 'circle' | 'location' | 'birthday' | 'likes' | 'note'>>;

export const getGarden = async () => (await api.get<Garden>('/garden')).data;
export const getPerson = async (id: number) => (await api.get<PersonDetail>(`/people/${id}`)).data;
export const createPerson = async (body: PersonInput) => (await api.post<PersonDetail>('/people', body)).data;
export const updatePerson = async (id: number, body: Partial<PersonInput> & { archived?: boolean }) =>
  (await api.patch<PersonDetail>(`/people/${id}`, body)).data;
export const deletePerson = async (id: number) => { await api.delete(`/people/${id}`); };

export const addEntry = async (id: number, body: { direction: Direction; text: string; keep_original?: boolean; resolves?: number[] }) =>
  (await api.post<{ entry: Entry; person: PersonDetail; ai_used: boolean }>(`/people/${id}/entries`, body)).data;
export const deleteEntry = async (id: number) => { await api.delete(`/entries/${id}`); };

export const addItem = async (personId: number, body: { kind: ItemKind; text: string }) =>
  (await api.post<FollowUp>(`/people/${personId}/items`, body)).data;
export const updateItem = async (id: number, body: { done?: boolean; text?: string }) =>
  (await api.patch<FollowUp>(`/items/${id}`, body)).data;
export const deleteItem = async (id: number) => { await api.delete(`/items/${id}`); };
