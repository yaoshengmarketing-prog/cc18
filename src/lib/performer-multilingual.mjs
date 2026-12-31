const normalize = (name) => name?.normalize('NFKC').replace(/\s/gu, '').toLowerCase();
const hanOnly = (name) => /^[\p{Script=Han}・\s]+$/u.test(name ?? '');
const kanaOnly = (name) => /^[\p{Script=Hiragana}\p{Script=Katakana}ー・\s]+$/u.test(name ?? '');
const romajiOnly = (name) => /^\p{Script=Latin}[\p{Script=Latin}\p{Mark} .’'-]*$/u.test(name ?? '');
const cleanName = (name) => typeof name === 'string' && name.trim() && !name.includes('[object Object]');
const hasSource = (source) => typeof source === 'string' && source.startsWith('https://');
const field = (value, source, kind, checked_at) => cleanName(value) && hasSource(source)
  ? {value: value.trim(), source, kind, ...(checked_at ? {checked_at} : {})}
  : null;
const sourcedName = (entry) => cleanName(entry?.value) && hasSource(entry.source) ? entry : null;

export function performerNames({person, profile, encyclopedia, rows, evidence, officialCast, exactAliases}) {
  const actorUrl = `https://cc18.tv/search.php?s_type=actor&s_tid=${person.stable_actor_id.split(':').at(-1)}`;
  const row = (key) => rows.find((item) => item.key === key);
  const fromRow = (key) => {
    const item = row(key)?.items.find(({source}) => source?.url);
    return item ? field(item.text, item.source.url, item.source.official ? 'official' : 'public') : null;
  };
  const fromProfile = (value) => field(value, profile?.name_source?.url,
    /官方|事務所|人物頁/u.test(profile?.name_source?.label ?? '') ? 'official' : 'public', profile?.name_source?.checked_at);
  const identity = encyclopedia?.identity;
  const identitySource = encyclopedia?.sources.find(({url}) => url.includes('s_tid='))
    ?? encyclopedia?.sources.find(({id}) => id === 'agency') ?? encyclopedia?.sources[0];
  const fromEncyclopedia = (value) => field(value, identitySource?.url, 'public', encyclopedia?.checked_at);
  const officialName = fromRow('name_ja');
  const officialRomaji = fromRow('name_romaji');
  const evidencedJapanese = sourcedName(evidence?.name_ja);
  const evidencedRomaji = sourcedName(evidence?.name_romaji);
  const credited = officialCast.get(person.stable_actor_id);
  const japanese = (evidencedJapanese?.kind === 'official' ? evidencedJapanese : null)
    ?? (officialName?.kind === 'official' ? officialName : null)
    ?? credited ?? fromProfile(profile?.name_ja) ?? fromEncyclopedia(identity?.name_ja)
    ?? officialName ?? evidencedJapanese ?? field(person.name_ja, actorUrl, 'public')
    ?? (kanaOnly(person.source_name) || /[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(person.source_name ?? '')
      ? field(person.source_name, actorUrl, 'public') : null);
  const chinese = fromRow('name_official_zh') ?? fromRow('name_tw_market')
    ?? field(person.display_name_zh_tw, actorUrl, 'public') ?? sourcedName(evidence?.display_name_zh_tw)
    ?? fromEncyclopedia(hanOnly(identity?.zh_main) ? identity.zh_main : null)
    ?? (hanOnly(person.source_name) ? field(person.source_name, actorUrl, 'retained_han')
      : hanOnly(japanese?.value) ? {...japanese, kind: 'retained_han'} : null);
  const romaji = [
    evidencedRomaji?.kind === 'official' ? evidencedRomaji : null, officialRomaji?.kind === 'official' ? officialRomaji : null,
    fromProfile(profile?.name_romaji), fromEncyclopedia(identity?.romaji), officialRomaji, evidencedRomaji,
  ].find((entry) => romajiOnly(entry?.value)) ?? null;
  const reading = [sourcedName(evidence?.name_kana), fromEncyclopedia(identity?.ruby),
    kanaOnly(japanese?.value) ? japanese : null].find((entry) => kanaOnly(entry?.value)) ?? null;
  const variants = [...(row('name_tw_market')?.variants ?? []), ...(row('aliases')?.items ?? []), ...(row('aliases')?.variants ?? [])]
    .map(({text, source}) => field(text, source?.url, source?.official ? 'official' : 'public')).filter(Boolean);
  const aliases = new Map([...(Array.isArray(evidence?.aliases) ? evidence.aliases.map(sourcedName) : []), ...variants,
    ...exactAliases.map(({name, spelling_source}) => field(name, spelling_source, 'public'))]
    .filter((entry) => cleanName(entry?.value) && ![chinese, japanese, reading, romaji].some((main) => normalize(main?.value) === normalize(entry.value)))
    .map((entry) => [normalize(entry.value), entry]));
  return {display_name_zh_tw: chinese, name_ja: japanese, name_kana: reading, name_romaji: romaji, aliases: [...aliases.values()]};
}

export function approvedPerformerNames(names, decision, actorId) {
  const actorUrl = 'https://cc18.tv/search.php?s_type=actor&s_tid=' + actorId.split(':').at(-1);
  const approved = (value) => field(value, decision.official_profile ?? actorUrl, 'editorial', decision.checked_at);
  const chinese = names.display_name_zh_tw;
  const japanese = names.name_ja;
  const romaji = names.name_romaji;
  const sameName = (fact, name) => normalize(fact?.value) === normalize(name);
  const decidedChinese = hanOnly(decision.primary) && !sameName(chinese, decision.primary) ? approved(decision.primary) : chinese;
  const decidedJapanese = sameName(japanese, decision.japanese) ? japanese : approved(decision.japanese);
  const decidedReading = decision.reading && !sameName(names.name_kana, decision.reading) ? approved(decision.reading) : names.name_kana;
  const decidedRomaji = romaji && sameName(romaji, decision.primary) ? {...romaji, value: decision.primary} : romaji;
  const excluded = new Set((decision.excluded_aliases ?? []).map(normalize));
  const aliases = new Map(names.aliases.filter(({value}) => !excluded.has(normalize(value)))
    .map((entry) => [normalize(entry.value), entry]));
  for (const name of decision.aliases ?? []) {
    if (!aliases.has(normalize(name))) aliases.set(normalize(name), {...approved(name), scope: 'profile_and_search'});
  }
  const formerSpellings = [[chinese, decidedChinese], [japanese, decidedJapanese], [names.name_kana, decidedReading]]
    .filter(([prior, current]) => prior && !sameName(prior, current?.value) && !excluded.has(normalize(prior.value)))
    .map(([prior]) => prior);
  return {display_name_zh_tw: decidedChinese, name_ja: decidedJapanese, name_kana: decidedReading,
    name_romaji: decidedRomaji, aliases: [...aliases.values()], former_spellings: formerSpellings};
}

export function mergeApprovedProfileNames(names, evidence, decision) {
  const profile = {...names, former_spellings: [...(names.former_spellings ?? [])]};
  const excluded = new Set([...(decision?.excluded_aliases ?? []), ...(decision?.search_only ?? [])].map(normalize));
  for (const key of ['display_name_zh_tw', 'name_ja']) {
    const fact = sourcedName(evidence[key]);
    const existing = names[key];
    if (!fact || normalize(existing?.value) === normalize(fact.value)) continue;
    if (existing) profile.former_spellings.push(existing);
    profile[key] = fact;
  }
  for (const key of ['name_kana', 'name_romaji']) {
    profile[key] ??= sourcedName(evidence[key]);
  }
  const represented = new Set([
    profile.display_name_zh_tw, profile.name_ja, profile.name_kana, profile.name_romaji,
    ...profile.former_spellings, ...names.aliases,
  ].filter(Boolean).map(({value}) => normalize(value)));
  const newAliases = (evidence.aliases ?? []).map(sourcedName).filter((fact) => {
    if (!fact) return false;
    const name = normalize(fact.value);
    if (excluded.has(name) || represented.has(name)) return false;
    represented.add(name);
    return true;
  });
  profile.aliases = [...names.aliases, ...newAliases];
  return profile;
}

export function additionalPerformerSearchNames(names) {
  const reverseName = (name) => {
    const parts = name.split(/\s+/u);
    return parts.length === 2 ? parts.toReversed().join(' ') : null;
  };
  const romaji = names.name_romaji?.value;
  const aliases = names.aliases.filter(({scope}) => scope === 'profile_and_search').map(({value}) => value);
  return [...new Set([
    names.display_name_zh_tw?.value, names.name_ja?.value, names.name_kana?.value, romaji,
    romaji ? reverseName(romaji) : null,
    ...aliases.flatMap((name) => romajiOnly(name) ? [name, reverseName(name)] : [name]),
  ].filter(cleanName))];
}

export function officialPerformerCredits(bindings, officialFacts, namesByActor) {
  const credits = new Map();
  for (const [index, {entry, master}] of bindings.entries()) {
    const facts = officialFacts[index];
    if (facts?.id !== entry.catalog_code || facts.fetch_status !== 'read') continue;
    const source = facts.sources?.find(({url}) => url?.startsWith('https://'))?.url;
    const cast = master.source.performer_relations;
    for (const name of facts.performers_ja ?? []) {
      const key = normalize(name);
      if (!key || !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(name)) continue;
      const matches = cast.filter(({stable_source_id: id, source_name}) =>
        [source_name, ...(namesByActor.get(id) ?? [])].some((candidate) => normalize(candidate) === key));
      if (matches.length !== 1) continue;
      const id = matches[0].stable_source_id;
      const record = field(name, source, 'official', facts.checked_at);
      if (record && !credits.has(id)) credits.set(id, record);
    }
  }
  return credits;
}
