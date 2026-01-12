// src/types-interfaces/salesforceInterfaces.ts

export interface SalesforceBaseRecord {
  Id: string;
  Name?: string;
}

export interface SalesforceLeadRecord extends SalesforceBaseRecord {
  Company?: string;
  Email?: string;
  Status?: string;
  Phone?: string;
}

export interface SalesforceAccountRecord extends SalesforceBaseRecord {
  Type?: string;
  Industry?: string;
  Phone?: string;
}

export interface SalesforceOpportunityRecord extends SalesforceBaseRecord {
  StageName?: string;
  Amount?: number;
  CloseDate?: string;
}

export type SalesforceRecord = SalesforceLeadRecord | SalesforceAccountRecord | SalesforceOpportunityRecord;

export interface PipedriveBaseRecord {
  id: number;
  name?: string;
}

export interface PipedrivePersonRecord extends PipedriveBaseRecord {
  email?: string;
  phone?: string;
  org_id?: number;
}

export interface PipedriveOrganizationRecord extends PipedriveBaseRecord {
  industry?: string;
  phone?: string;
}

export interface PipedriveDealRecord extends PipedriveBaseRecord {
  title?: string;
  value?: number;
  stage_id?: number;
  expected_close_date?: string;
  org_id?: number;
  person_id?: number;
}

export type PipedriveRecord =
  | PipedrivePersonRecord
  | PipedriveOrganizationRecord
  | PipedriveDealRecord;
