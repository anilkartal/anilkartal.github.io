import { useId, useState } from 'react';
import { CircleHelp, ClipboardCheck, ListChecks, LoaderCircle, ShieldCheck, Sparkles } from 'lucide-react';

type Tab = 'summary' | 'risks' | 'scenarios';

type Risk = {
  level: 'Yüksek' | 'Orta' | 'Düşük';
  title: string;
  reason: string;
};

type Scenario = {
  title: string;
  priority: 'Yüksek' | 'Orta' | 'Düşük';
  result: string;
};

const baseRisks: Risk[] = [
  { level: 'Yüksek', title: 'Geçersiz veya eksik veri', reason: 'Zorunlu alanlar, formatlar ve boş değerler kullanıcı akışını bozabilir.' },
  { level: 'Orta', title: 'State tutarsızlığı', reason: 'İşlem sonrası ekranda görünen bilgi ile kayıtlı state farklılaşabilir.' },
  { level: 'Orta', title: 'Tekrarlı işlem', reason: 'Aynı isteğin yeniden gönderilmesi istenmeyen sonuçlara yol açabilir.' },
];

const baseScenarios: Scenario[] = [
  { title: 'Geçerli bilgilerle akışı tamamla', priority: 'Yüksek', result: 'Kullanıcı işlemi tamamlar ve doğru başarı durumu gösterilir.' },
  { title: 'Zorunlu alanları boş bırak', priority: 'Yüksek', result: 'Alan bazlı, anlaşılır doğrulama mesajları gösterilir.' },
  { title: 'Geçersiz veri formatı gir', priority: 'Orta', result: 'İşlem başlatılmaz ve kullanıcı doğru biçim için yönlendirilir.' },
  { title: 'İsteği art arda gönder', priority: 'Orta', result: 'Tekrarlı işlem engellenir veya sonuç idempotency kuralına uygun kalır.' },
];

function deriveResults(input: string) {
  const text = input.toLocaleLowerCase('tr-TR');
  const isPayment = /ödeme|kart|tutar|para/.test(text);
  const isAccount = /şifre|giriş|hesap|e-posta|kullanıcı/.test(text);

  const risks = [...baseRisks];
  const scenarios = [...baseScenarios];

  if (isPayment) {
    risks.unshift({ level: 'Yüksek', title: 'Ödeme ve tutar doğruluğu', reason: 'Tutar, para birimi veya başarısız ödeme sonrası sipariş state’i tutarsız olabilir.' });
    scenarios.unshift({ title: 'Başarısız ödeme sonrası siparişi kontrol et', priority: 'Yüksek', result: 'Sipariş tamamlanmaz, kullanıcı bilgilendirilir ve kayıtlar tutarlı kalır.' });
  }

  if (isAccount) {
    risks.unshift({ level: 'Yüksek', title: 'Yetkilendirme ve hesap güvenliği', reason: 'Geçersiz kimlik bilgileri veya süresi dolmuş bağlantılar doğru ele alınmalıdır.' });
    scenarios.unshift({ title: 'Geçersiz kimlik bilgisiyle dene', priority: 'Yüksek', result: 'Erişim verilmez ve güvenli, anlaşılır bir hata mesajı gösterilir.' });
  }

  return {
    risks: risks.slice(0, 4),
    scenarios: scenarios.slice(0, 5),
    riskLevel: risks.some((risk) => risk.level === 'Yüksek') ? 'Yüksek' : 'Orta',
    estimatedTests: Math.max(8, scenarios.length * 3),
    estimatedTime: `${Math.max(15, scenarios.length * 5)} dk`,
    automation: isPayment || isAccount ? '%70 uygun' : '%60 uygun',
    note: isPayment
      ? 'Ödeme akışında başarısız işlem, tekrarlı istek ve tutar doğruluğunu öncelikli manuel kontroller olarak ele alın.'
      : isAccount
        ? 'Hesap akışında geçersiz bağlantı, hata mesajı ve state geçişlerini öncelikli manuel olarak doğrulayın.'
        : 'İş kuralını, boş ve geçersiz inputları, işlem sonrası state’i ve tekrarlı istek davranışını manuel olarak doğrulayın.',
  };
}

export default function AiQaCopilot() {
  const textareaId = useId();
  const [input, setInput] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('summary');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [results, setResults] = useState(() => deriveResults(''));

  const canAnalyze = input.trim().length > 0 && !isAnalyzing;

  function analyze() {
    if (!canAnalyze) return;
    setIsAnalyzing(true);
    window.setTimeout(() => {
      setResults(deriveResults(input));
      setHasAnalyzed(true);
      setActiveTab('summary');
      setIsAnalyzing(false);
    }, 650);
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'summary', label: 'Özet' },
    { id: 'risks', label: 'Risk Analizi' },
    { id: 'scenarios', label: 'Test Senaryoları' },
  ];

  return (
    <div className="copilot-shell">
      <aside className="copilot-intro" aria-labelledby="copilot-intro-title">
        <p className="copilot-eyebrow">AI QA COPILOT</p>
        <h1 id="copilot-intro-title">AI destekli test asistanınız.</h1>
        <p className="copilot-description">Bir özellik veya user story girin. AI; riskleri, manuel test senaryolarını ve kalite notunu hazırlasın.</p>

        <div className="copilot-features">
          <div className="copilot-feature">
            <span className="copilot-feature-icon"><ShieldCheck size={22} aria-hidden="true" /></span>
            <div><h2>Risk Analizi</h2><p>Olası kalite risklerini belirler.</p></div>
          </div>
          <div className="copilot-feature">
            <span className="copilot-feature-icon"><ListChecks size={22} aria-hidden="true" /></span>
            <div><h2>Test Senaryoları</h2><p>Manuel test senaryolarını oluşturur.</p></div>
          </div>
        </div>

        <section className="copilot-how" aria-labelledby="copilot-how-title">
          <CircleHelp size={25} aria-hidden="true" />
          <div>
            <h2 id="copilot-how-title">Nasıl Kullanılır?</h2>
            <p>Bir özellik veya user story yazın ve “Analiz Et” butonuna basın. Demo analiz, temel manuel QA çıktıları üretir.</p>
          </div>
        </section>
      </aside>

      <div className="copilot-workspace">
        <section className="copilot-panel" aria-labelledby="copilot-input-title">
          <div className="copilot-panel-heading">
            <span>01</span><h2 id="copilot-input-title">Özellik veya User Story Girin</h2>
          </div>
          <label className="sr-only" htmlFor={textareaId}>Özellik veya User Story</label>
          <textarea
            id={textareaId}
            value={input}
            maxLength={2000}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Örnek: Kullanıcı, e-posta ile şifresini sıfırlayabilmelidir."
            aria-describedby={`${textareaId}-count`}
          />
          <div className="copilot-input-footer">
            <p id={`${textareaId}-count`} className="copilot-count" aria-live="polite">{input.length} / 2000</p>
            <button type="button" className="copilot-analyze" onClick={analyze} disabled={!canAnalyze}>
              {isAnalyzing ? <LoaderCircle size={18} className="copilot-spinner" aria-hidden="true" /> : <Sparkles size={18} aria-hidden="true" />}
              {isAnalyzing ? 'Analiz ediliyor' : 'Analiz Et'}
            </button>
          </div>
          {!input.trim() && <p className="copilot-help">Analiz için önce bir özellik veya user story girin.</p>}
        </section>

        <section className="copilot-panel copilot-results" aria-labelledby="copilot-results-title" aria-live="polite">
          <div className="copilot-panel-heading"><span>02</span><h2 id="copilot-results-title">Sonuçlar</h2></div>
          {!hasAnalyzed ? (
            <div className="copilot-empty">
              <ClipboardCheck size={30} aria-hidden="true" />
              <p>Henüz analiz sonucu yok.</p>
              <span>Özellik detayını girip analiz başlattığınızda manuel QA odaklı öneriler burada görünür.</span>
            </div>
          ) : (
            <>
              <div className="copilot-tabs" role="tablist" aria-label="Analiz sonuçları">
                {tabs.map((tab) => (
                  <button key={tab.id} type="button" role="tab" id={`copilot-tab-${tab.id}`} aria-selected={activeTab === tab.id} aria-controls={`copilot-panel-${tab.id}`} className={activeTab === tab.id ? 'is-active' : ''} onClick={() => setActiveTab(tab.id)}>{tab.label}</button>
                ))}
              </div>

              {activeTab === 'summary' && <div role="tabpanel" id="copilot-panel-summary" aria-labelledby="copilot-tab-summary">
                <div className="copilot-metrics">
                  <article className="copilot-metric"><p>Risk Seviyesi</p><strong className={`risk-${results.riskLevel.toLocaleLowerCase('tr-TR')}`}>{results.riskLevel}</strong><span className="copilot-risk-bar" aria-hidden="true"><i /></span></article>
                  <article className="copilot-metric"><p>Tahmini Test Sayısı</p><strong>{results.estimatedTests}</strong><span>Temel manuel kapsam</span></article>
                  <article className="copilot-metric"><p>Tahmini Süre</p><strong>{results.estimatedTime}</strong><span>İlk değerlendirme</span></article>
                  <article className="copilot-metric"><p>Otomasyon Önerisi</p><strong className="automation">{results.automation}</strong><span>Tekrarlanan akışlar için</span></article>
                </div>
                <article className="copilot-note"><h3>AI Notu</h3><p>{results.note}</p></article>
              </div>}

              {activeTab === 'risks' && <div role="tabpanel" id="copilot-panel-risks" aria-labelledby="copilot-tab-risks" className="copilot-list">
                {results.risks.map((risk) => <article className="copilot-list-item" key={risk.title}><span className={`copilot-badge badge-${risk.level.toLocaleLowerCase('tr-TR')}`}>{risk.level}</span><div><h3>{risk.title}</h3><p>{risk.reason}</p></div></article>)}
              </div>}

              {activeTab === 'scenarios' && <div role="tabpanel" id="copilot-panel-scenarios" aria-labelledby="copilot-tab-scenarios" className="copilot-list">
                {results.scenarios.map((scenario) => <article className="copilot-list-item" key={scenario.title}><span className={`copilot-badge badge-${scenario.priority.toLocaleLowerCase('tr-TR')}`}>{scenario.priority}</span><div><h3>{scenario.title}</h3><p><b>Beklenen sonuç:</b> {scenario.result}</p></div></article>)}
              </div>}
            </>
          )}
        </section>
      </div>

      <style>{`
        .copilot-shell { display: grid; grid-template-columns: minmax(260px, .8fr) minmax(0, 1.7fr); border: 1px solid var(--border); border-radius: var(--radius-xl); overflow: hidden; background: var(--bg-elevated); box-shadow: var(--shadow-md); }
        .copilot-intro { padding: clamp(1.5rem, 4vw, 3rem); border-right: 1px solid var(--border); background: linear-gradient(145deg, var(--accent-bg), var(--bg-elevated) 56%); }
        .copilot-eyebrow { font-family: var(--font-mono); font-size: var(--text-xs); font-weight: 600; letter-spacing: var(--tracking-widest); color: var(--accent); margin-bottom: var(--space-5); }
        .copilot-intro h1 { font-size: clamp(2rem, 3.4vw, 3.2rem); margin-bottom: var(--space-5); max-width: 11ch; }
        .copilot-description { font-size: var(--text-lg); max-width: 31ch; }
        .copilot-features { display: grid; gap: var(--space-5); margin-top: var(--space-12); }
        .copilot-feature { display: flex; gap: var(--space-4); align-items: flex-start; }
        .copilot-feature-icon { color: var(--accent); border: 1px solid var(--accent); border-radius: var(--radius-lg); padding: .7rem; display: grid; place-items: center; }
        .copilot-feature h2, .copilot-how h2 { font-size: var(--text-lg); margin-bottom: var(--space-1); }
        .copilot-feature p, .copilot-how p { font-size: var(--text-sm); }
        .copilot-how { display: flex; align-items: flex-start; gap: var(--space-3); margin-top: var(--space-12); padding: var(--space-5); border: 1px solid var(--accent); border-radius: var(--radius-xl); background: color-mix(in srgb, var(--accent-bg) 72%, transparent); color: var(--accent); }
        .copilot-how div { color: var(--text); }
        .copilot-workspace { padding: clamp(1rem, 2.5vw, 2rem); display: grid; align-content: start; gap: var(--space-5); background: var(--bg); }
        .copilot-panel { padding: clamp(1.25rem, 2.5vw, 1.75rem); border: 1px solid var(--border); border-radius: var(--radius-xl); background: var(--bg-elevated); }
        .copilot-panel-heading { display: flex; align-items: baseline; gap: var(--space-2); margin-bottom: var(--space-5); }
        .copilot-panel-heading span { font-family: var(--font-mono); font-size: var(--text-sm); color: var(--accent); }
        .copilot-panel-heading h2 { font-size: var(--text-2xl); }
        .copilot-panel textarea { width: 100%; min-height: 12rem; resize: vertical; border: 1px solid var(--border-strong); border-radius: var(--radius-lg); padding: var(--space-4); font: inherit; line-height: var(--leading-relaxed); color: var(--text); background: var(--bg); transition: border-color var(--duration-fast) var(--ease-out), box-shadow var(--duration-fast) var(--ease-out); }
        .copilot-panel textarea::placeholder { color: var(--text-faint); }
        .copilot-panel textarea:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent); }
        .copilot-input-footer { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); margin-top: var(--space-3); }
        .copilot-count, .copilot-help { font-family: var(--font-mono); font-size: var(--text-xs); color: var(--text-faint); }
        .copilot-help { margin-top: var(--space-3); }
        .copilot-analyze { display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2); min-height: 2.75rem; padding: .625rem 1rem; border: 1px solid var(--accent); border-radius: var(--radius-md); font: inherit; font-weight: 600; color: #fff; background: var(--accent); cursor: pointer; transition: background var(--duration-fast) var(--ease-out), opacity var(--duration-fast) var(--ease-out); }
        .copilot-analyze:hover:not(:disabled) { background: var(--accent-hover); }
        .copilot-analyze:disabled { cursor: not-allowed; opacity: .45; }
        .copilot-spinner { animation: copilot-spin 900ms linear infinite; }
        @keyframes copilot-spin { to { transform: rotate(360deg); } }
        .copilot-tabs { display: flex; gap: var(--space-2); flex-wrap: wrap; margin-bottom: var(--space-5); }
        .copilot-tabs button { border: 1px solid var(--border-strong); border-radius: var(--radius-md); padding: .55rem .9rem; color: var(--text-muted); background: transparent; font: inherit; cursor: pointer; }
        .copilot-tabs button:hover, .copilot-tabs button.is-active { color: #fff; border-color: var(--accent); background: var(--accent); }
        .copilot-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-3); }
        .copilot-metric, .copilot-note, .copilot-list-item { border: 1px solid var(--border); border-radius: var(--radius-lg); padding: var(--space-4); background: var(--bg); }
        .copilot-metric p { font-size: var(--text-sm); font-weight: 500; color: var(--text); }
        .copilot-metric strong { display: block; font-size: var(--text-2xl); color: var(--accent); margin-top: var(--space-4); }
        .copilot-metric .risk-yüksek { color: #dc2626; } .copilot-metric .risk-orta { color: #d97706; } .copilot-metric .automation { color: #16a34a; }
        .copilot-metric > span:not(.copilot-risk-bar) { display: block; font-size: var(--text-xs); color: var(--text-muted); margin-top: var(--space-2); }
        .copilot-risk-bar { display: block; width: 100%; height: .35rem; margin-top: var(--space-4); border-radius: 999px; background: var(--border); overflow: hidden; }.copilot-risk-bar i { display:block; width: 72%; height:100%; background:#d97706; }
        .copilot-note { margin-top: var(--space-3); }.copilot-note h3 { font-size: var(--text-lg); margin-bottom: var(--space-2); }
        .copilot-list { display: grid; gap: var(--space-3); }.copilot-list-item { display: grid; grid-template-columns: auto 1fr; gap: var(--space-3); }.copilot-list-item h3 { font-size: var(--text-base); margin-bottom: var(--space-1); }.copilot-list-item p { font-size: var(--text-sm); }.copilot-list-item b { color: var(--text); }
        .copilot-badge { align-self: start; min-width: 3.9rem; text-align: center; padding: .22rem .4rem; border-radius: var(--radius-sm); font-family: var(--font-mono); font-size: .65rem; font-weight: 600; }.badge-yüksek { color: #b91c1c; background: #fee2e2; }.badge-orta { color: #b45309; background: #fef3c7; }.badge-düşük { color: #15803d; background: #dcfce7; }
        [data-theme="dark"] .badge-yüksek { color: #fca5a5; background: #451a1a; } [data-theme="dark"] .badge-orta { color: #fcd34d; background: #451a03; } [data-theme="dark"] .badge-düşük { color: #86efac; background: #052e16; }
        .copilot-empty { min-height: 16rem; display: grid; place-content: center; justify-items: center; text-align: center; gap: var(--space-2); color: var(--text-faint); }.copilot-empty p { color: var(--text); font-weight: 500; }.copilot-empty span { max-width: 42ch; font-size: var(--text-sm); }
        @media (max-width: 1023px) { .copilot-shell { grid-template-columns: 1fr; }.copilot-intro { border-right: 0; border-bottom: 1px solid var(--border); }.copilot-intro h1 { max-width: none; }.copilot-features { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: var(--space-8); }.copilot-how { margin-top: var(--space-8); }.copilot-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 600px) { .copilot-features, .copilot-metrics { grid-template-columns: 1fr; }.copilot-input-footer { align-items: flex-start; flex-direction: column; }.copilot-analyze { width: 100%; }.copilot-tabs { display: grid; grid-template-columns: 1fr; }.copilot-panel textarea { min-height: 10rem; } }
      `}</style>
    </div>
  );
}
