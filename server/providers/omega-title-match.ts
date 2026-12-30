export interface OmegaSeriesCandidate { crId?: string; type?: string; title?: string; }
export function normalizeOmegaTitle(value: string): string { return value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(); }
/** Retorna somente correspondências exatas ou por inclusão; nunca escolhe o primeiro resultado à força. */
export function findOmegaSeriesMatch(query: string, candidates: OmegaSeriesCandidate[]): OmegaSeriesCandidate | null {
 const normalizedQuery=normalizeOmegaTitle(query); if(!normalizedQuery) return null;
 const valid=candidates.filter(c=>typeof c.crId==='string'&&c.crId.length>0&&typeof c.title==='string'&&(c.type??'series')==='series');
 return valid.find(c=>normalizeOmegaTitle(c.title!)===normalizedQuery) ?? valid.find(c=>{const t=normalizeOmegaTitle(c.title!);return t.length>0&&(t.includes(normalizedQuery)||normalizedQuery.includes(t));}) ?? null;
}
