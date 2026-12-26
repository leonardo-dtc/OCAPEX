// Facts for Host a Visit and Join (spec section 15 Q5). A null fact is omitted from its page.
export interface VisitFacts {
  length: string | null;
  musicians: string | null;
  cost: string | null;
  leadTime: string | null;
  areas: string | null;
  venueProvides: string | null;
  afterMusic: string | null;
  quote: { text: string; name: string; title: string; facility: string } | null;
}

export interface JoinFacts {
  ages: string | null;
  levels: string | null;
  auditions: string | null;
  frequency: string | null;
  serviceHours: string | null;
  location: string | null;
}

export const visit: VisitFacts = {
  length: null,
  musicians: null,
  cost: null,
  leadTime: null,
  areas: null,
  venueProvides: null,
  afterMusic: null,
  quote: null,
};

export const join: JoinFacts = {
  ages: null,
  levels: null,
  auditions: null,
  frequency: null,
  serviceHours: null,
  location: null,
};
