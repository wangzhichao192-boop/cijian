import {normalize} from './core.js?v=20261127-p1';

export const libraryQuery = text => normalize(text).replace(/\s+/g,' ').trim();

export function searchLibrary(catalog, query, {studied, mastered, favorites, quizWords, filter='all', onlyFavorites=false, onlyQuizzes=false}) {
 const matches = [];
 for (const entry of catalog) {
  const exact = query && (entry.head===query || entry.key===query);
  const visible = (!onlyFavorites || favorites.has(entry.id)) && (!onlyQuizzes || quizWords.has(entry.id)) &&
    (filter==='all' || (filter==='learned' ? mastered.has(entry.id) : !!entry.id && !mastered.has(entry.id)));
  if (!visible && !exact) continue;
  if (!query) {
   if (studied.has(entry.id)) matches.push({entry, rank:0, outside:false});
   continue;
  }
  let rank;
  if (exact) rank=0;
  else if (entry.aliases.includes(query)) rank=1;
  else if (entry.key.startsWith(query) || entry.head.startsWith(query)) rank=2;
  else if (entry.search.replace(/（[^）]*）|\([^)]*\)/g,'').includes(query)) rank=3;
  else if (entry.search.includes(query) || entry.aliases.some(form=>form.includes(query))) rank=4;
  else continue;
  matches.push({entry, rank, outside:!visible});
 }
 if (query) matches.sort((a,b)=>a.rank-b.rank || Number(a.outside)-Number(b.outside));
 return matches;
}
