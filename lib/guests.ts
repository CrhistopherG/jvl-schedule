export type GuestLink = { id: string; name: string; token: string };

export type GuestMatch = {
  id: string;
  opponent: string;
  round: string;
  starts_at: string;
  ends_at: string;
  deadline: string;
  scheduled_at: string | null;
  slots: string[];
};

export type GuestPage = { name: string; team: string; matches: GuestMatch[] };
