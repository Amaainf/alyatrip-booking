export interface DocMedia {
  kind: "image" | "video";
  alt: string;
  url: string;
  index: number;
  i: number;
}

export interface DocHeading {
  level: number;
  text: string;
}

export interface DocPage {
  url: string;
  slug: string;
  title: string;
  bytes: number;
  headings: DocHeading[];
  body: string;
  media: DocMedia[];
  group: string;
  order: number;
}

export interface DocSection {
  id: string;
  label: string;
  pages: DocPage[];
}
