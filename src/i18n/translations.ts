export type Lang = 'tr' | 'en';

export const translations = {
  tr: {
    meta: {
      title: 'KORTEXA — AI Systems & Lab',
      description: 'Kortexa yapay zeka projeleri ve deney laboratuvarı.',
    },
    nav: {
      index: 'INDEX',
      projects: 'PROJELER',
      lab: 'LAB',
      search: 'ARA',
    },
    status: {
      online: 'DURUM: AKTİF',
      telemetry: 'TELEMETRİ',
      live: 'CANLI',
      projectsCount: 'PROJELER',
      experimentsCount: 'DENEYLER',
      openSourceCount: 'AÇIK KAYNAK',
      clock: 'SİSTEM SAATİ',
    },
    hero: {
      indexLabel: '[ 00 / INDEX ]',
      buildTag: 'KORTEXA // AI LAB',
      headlineLine1: 'YAPAY ZEKA PROJELERİ,',
      headlineLine2: 'AJANLAR & DENEYLER.',
      ctaProjects: 'PROJELERİ AÇ',
      ctaLab: 'LAB KAYITLARI',
    },
    sections: {
      projectsEyebrow: '[ 01 / PROJELER ]',
      projectsTitle: 'AI PROJELERİ',
      viewAll: 'TÜMÜNÜ GÖR →',
      labEyebrow: '[ 02 / LABORATUVAR ]',
      labTitle: 'DENEY KAYITLARI',
      allFilter: 'TÜMÜ',
    },
    empty: {
      projectsCode: 'SLOT // 00',
      projectsTitle: 'HENÜZ PROJE EKLENMEDİ',
      projectsHint: 'src/content/projects/tr/ klasörüne bir .mdx dosyası eklediğinizde burada otomatik olarak görünür.',
      labCode: 'LOG // 00',
      labTitle: 'HENÜZ DENEY KAYDI YOK',
      labHint: 'src/content/experiments/tr/ klasörüne bir .mdx dosyası eklediğinizde burada otomatik olarak listelenir.',
    },
    entry: {
      backToProjects: '← PROJELERE DÖN',
      backToLab: '← LAB KAYITLARINA DÖN',
      onThisPage: 'İÇİNDEKİLER',
      github: 'KAYNAK KOD ↗',
      demo: 'CANLI DEMO ↗',
    },
    badges: {
      active: 'AKTİF',
      prototype: 'PROTOTİP',
      'open-source': 'AÇIK KAYNAK',
      research: 'ARAŞTIRMA',
      completed: 'TAMAMLANDI',
    },
    command: {
      placeholder: 'Proje, deney veya sayfa ara...',
      empty: 'Eşleşen kayıt bulunamadı.',
      navGroup: 'GEZİNTİ',
      entriesGroup: 'KAYITLAR',
      esc: 'ESC',
    },
    footer: {
      colophon: 'KORTEXA // AI LAB',
    },
  },
  en: {
    meta: {
      title: 'KORTEXA — AI Systems & Lab',
      description: 'Kortexa artificial intelligence projects and experimental lab.',
    },
    nav: {
      index: 'INDEX',
      projects: 'PROJECTS',
      lab: 'LAB',
      search: 'SEARCH',
    },
    status: {
      online: 'STATUS: ACTIVE',
      telemetry: 'TELEMETRY',
      live: 'LIVE',
      projectsCount: 'PROJECTS',
      experimentsCount: 'EXPERIMENTS',
      openSourceCount: 'OPEN SOURCE',
      clock: 'SYSTEM CLOCK',
    },
    hero: {
      indexLabel: '[ 00 / INDEX ]',
      buildTag: 'KORTEXA // AI LAB',
      headlineLine1: 'APPLIED AI TOOLS,',
      headlineLine2: 'AGENTS & EXPERIMENTS.',
      ctaProjects: 'OPEN PROJECTS',
      ctaLab: 'LAB LOGS',
    },
    sections: {
      projectsEyebrow: '[ 01 / PROJECTS ]',
      projectsTitle: 'AI PROJECTS',
      viewAll: 'VIEW ALL →',
      labEyebrow: '[ 02 / LAB ]',
      labTitle: 'EXPERIMENT LOGS',
      allFilter: 'ALL',
    },
    empty: {
      projectsCode: 'SLOT // 00',
      projectsTitle: 'NO PROJECTS PUBLISHED YET',
      projectsHint: 'Add an .mdx file under src/content/projects/en/ and it will automatically appear in this Bento grid.',
      labCode: 'LOG // 00',
      labTitle: 'NO EXPERIMENT LOGS YET',
      labHint: 'Add an .mdx file under src/content/experiments/en/ and it will automatically appear here.',
    },
    entry: {
      backToProjects: '← BACK TO PROJECTS',
      backToLab: '← BACK TO LAB',
      onThisPage: 'INDEX',
      github: 'SOURCE ↗',
      demo: 'LIVE DEMO ↗',
    },
    badges: {
      active: 'ACTIVE',
      prototype: 'PROTOTYPE',
      'open-source': 'OPEN-SOURCE',
      research: 'RESEARCH',
      completed: 'COMPLETED',
    },
    command: {
      placeholder: 'Search projects, experiments, or routes...',
      empty: 'No matching entries.',
      navGroup: 'NAVIGATION',
      entriesGroup: 'ENTRIES',
      esc: 'ESC',
    },
    footer: {
      colophon: 'KORTEXA // AI LAB',
    },
  },
} as const;

export function getRoutes(lang: Lang) {
  if (lang === 'en') {
    return {
      home: '/en/',
      projects: '/en/projects/',
      lab: '/en/lab/',
    };
  }
  return {
    home: '/',
    projects: '/projeler/',
    lab: '/lab/',
  };
}

export function getAlternateUrl(pathname: string, targetLang: Lang): string {
  const clean = pathname.endsWith('/') ? pathname : `${pathname}/`;
  if (targetLang === 'en') {
    if (clean === '/') return '/en/';
    if (clean.startsWith('/projeler/')) return clean.replace('/projeler/', '/en/projects/');
    if (clean.startsWith('/lab/')) return clean.replace('/lab/', '/en/lab/');
    if (clean.startsWith('/en/')) return clean;
    return '/en/';
  } else {
    if (clean === '/en/') return '/';
    if (clean.startsWith('/en/projects/')) return clean.replace('/en/projects/', '/projeler/');
    if (clean.startsWith('/en/lab/')) return clean.replace('/en/lab/', '/lab/');
    return clean;
  }
}

export function formatDate(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}
