export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ParamSpec {
  name: string;
  in: "query" | "path" | "header" | "cookie";
  required: boolean;
  type: string;
  description: string;
  example?: unknown;
  enum?: string[];
}

export interface BodyProp {
  name: string;
  type: string;
  required: boolean;
  description: string;
  example?: unknown;
  enum?: string[];
}

export interface BodySpec {
  contentType: string;
  required: boolean;
  properties: BodyProp[];
  example?: unknown;
}

export interface ResponseSpec {
  code: string;
  description: string;
}

export interface CodeExample {
  lang: string;
  label: string;
  code: string;
}

export interface Endpoint {
  id: string;
  group: string;
  groupSlug: string;
  method: HttpMethod;
  path: string;
  name: string;
  description: string;
  tags: string[];
  params: ParamSpec[];
  body: BodySpec | null;
  responses: ResponseSpec[];
  examples: CodeExample[];
  deprecated: boolean;
}

export interface ApiGroup {
  name: string;
  slug: string;
  title: string;
  desc: string;
  color: string;
  spec: string;
  specUrl: string;
  count: number;
}

export interface Catalog {
  baseUrl: string;
  groups: ApiGroup[];
  endpoints: Endpoint[];
}
