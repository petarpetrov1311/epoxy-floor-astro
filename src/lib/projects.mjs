/** Derives presentation data for project collection entries. Content loading stays in Astro via getCollection(). */
export function deriveProjects(projectEntries, serviceEntries) {
  const byId = new Map(serviceEntries.map((entry) => [`${entry.collection}/${entry.id}`, entry]));
  return projectEntries.map((project) => {
    const data = project.data;
    const id = `proekti/${project.id}`;
    const systems = (data.sistemi || []).map((reference) => {
      const entry = byId.get(reference);
      if (!entry) throw new Error(`${id}: unknown system ${reference}`);
      return { id: reference, data: entry.data, label: entry.data.title, href: `/nastilki/${entry.data.slug}` };
    });
    const applicationEntry = data.prilozhenie ? byId.get(data.prilozhenie) : null;
    if (data.prilozhenie && !applicationEntry) throw new Error(`${id}: unknown application ${data.prilozhenie}`);
    const photos = data.snimki || [];
    const hero = data.hero ? photos.find((photo) => photo.src === data.hero) : photos.find((photo) => photo.w >= photo.h);
    if (!hero) throw new Error(`${id}: no usable hero image`);
    for (const photo of photos) if (!photo.src.startsWith('/media/proekti/')) throw new Error(`${id}: image must be in /media/proekti/: ${photo.src}`);
    const names = systems.map(({ id: ref, data: system }) => ref === 'nastilki/epoksidni' ? 'Епоксидна настилка' : ref === 'nastilki/mortel' ? 'Мортелна настилка' : ref === 'nastilki/pu-tsiment' ? 'Полиуретан-циментова настилка' : system.title);
    const displaySystem = names.join(' и ');
    const objectName = data.obekt || 'Обект';
    const title = data.title || `${displaySystem} в ${objectName}${data.grad ? ` — ${data.grad}` : ''}`;
    const titleCandidate = `${displaySystem} в ${objectName}${data.grad ? `, ${data.grad}` : ''}`;
    const seoTitle = data.seoTitle || (titleCandidate.length <= 44 ? `${titleCandidate} | EPOXY FLOORS` : titleCandidate);
    const firstResult = data.rezultat?.split(/(?<=[.!?])\s/u)[0] || '';
    const facts = `${objectName.charAt(0).toLocaleUpperCase('bg-BG')}${objectName.slice(1)}${data.grad ? ` в ${data.grad}` : ''}: ${displaySystem.toLocaleLowerCase('bg-BG')}${data.plosht != null ? `, ${data.plosht} кв.м` : ''}${data.srok != null ? ` за ${data.srok} работни дни` : ''}.`;
    const description = data.description || [facts, firstResult].filter(Boolean).join(' ');
    const keyword = data.keyword || `${systems.map((system) => system.data.keyword || system.label).join(' и ').toLocaleLowerCase('bg-BG')} ${objectName}`;
    const url = `/proekti/${data.slug}`;
    return { id, url, data: { ...data, title, seoTitle, description, keyword, _project: { hero, photos, sys: systems } }, systems,
      application: applicationEntry ? { label: applicationEntry.data.title, href: `/nastilki/${applicationEntry.data.slug}` } : null, hero };
  });
}
