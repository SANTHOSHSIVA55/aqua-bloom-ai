import React from 'react'
import { Link, useParams } from 'react-router-dom'
import Loading from '../components/ui/Loading'
import ErrorState from '../components/ui/ErrorState'
import DataSourceBadge from '../components/datasets/DataSourceBadge'
import { useDataset } from '../hooks/queries'
import { formatNumber, formatDateTime } from '../utils/format'

const COUNTRY_FLAGS = {
  BD: '🇧🇩', CO: '🇨🇴', ID: '🇮🇩', IN: '🇮🇳', MA: '🇲🇦',
}

const QUALITY_COLORS = {
  VALID: { text: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/40' },
  SUSPECT: { text: 'text-yellow-300', bg: 'bg-yellow-500/10', border: 'border-yellow-500/40' },
  MISSING: { text: 'text-slate-300', bg: 'bg-slate-500/10', border: 'border-slate-500/40' },
  OUTLIER: { text: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/40' },
}

export default function DatasetDetail() {
  const { id } = useParams()
  const { data: dataset, isLoading, isError, error, refetch } = useDataset(id)

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#141414] font-sans">
        <DetailNav />
        <div className="pt-24 max-w-[1400px] mx-auto px-4 sm:px-8">
          <Loading label="Loading dataset registry entry..." />
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-[#141414] font-sans">
        <DetailNav />
        <div className="pt-24 max-w-[1400px] mx-auto px-4 sm:px-8">
          <ErrorState message={error.message} onRetry={refetch} />
        </div>
      </div>
    )
  }

  if (!dataset) {
    return (
      <div className="min-h-screen bg-[#141414] font-sans">
        <DetailNav />
        <div className="pt-24 max-w-[1400px] mx-auto px-4 sm:px-8">
          <ErrorState message="Dataset not found or not yet verified." />
        </div>
      </div>
    )
  }

  const period = dataset.observation_period || {}
  const quality = dataset.quality || {}
  const stats = dataset.parameter_stats || []
  const species = dataset.fish_species || []
  const rawFiles = dataset.raw_files || []

  return (
    <div className="min-h-screen bg-[#141414] font-sans">
      <DetailNav />

      <div className="p-4 sm:p-8 md:p-12 pt-24 max-w-[1400px] mx-auto space-y-8 md:space-y-10">
        <Link
          to="/datasets"
          className="inline-flex items-center gap-2 text-[10px] font-bold text-slate-400 hover:text-white uppercase tracking-wider min-h-[44px] px-2 py-2"
        >
          ← Back to Research Registry
        </Link>

        <div className="border-b border-[#2f2f2f] pb-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="min-w-0">
              <div className="flex items-start gap-4">
                <span className="text-5xl shrink-0">{COUNTRY_FLAGS[dataset.country_code] || '🌐'}</span>
                <div className="min-w-0">
                  <h1 className="text-2xl sm:text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">
                    {dataset.name}
                  </h1>
                  {dataset.original_name && (
                    <p className="text-xs text-slate-500 font-medium mt-1">Original dataset: “{dataset.original_name}”</p>
                  )}
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-2">
                    {dataset.country_name}{dataset.region ? ` · ${dataset.region}` : ''} · {dataset.institution || '—'}
                  </p>
                </div>
              </div>
            </div>
            <div className="shrink-0">
              <DataSourceBadge dataset={dataset} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8">
          <div className="md:col-span-8 space-y-6">
            <section className="bg-black/40 border border-[#2f2f2f] rounded-lg p-5 sm:p-6">
              <h2 className="text-xs sm:text-sm font-extrabold text-white tracking-wider uppercase mb-4 border-l-[3px] border-[#E50914] pl-3">
                Dataset Overview
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{dataset.description || 'No description provided.'}</p>
              {dataset.methodology && (
                <>
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-5 mb-2">Methodology</h3>
                  <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-line">{dataset.methodology}</p>
                </>
              )}
              {rawFiles.length > 0 && (
                <>
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-5 mb-2">Raw Files</h3>
                  <div className="flex flex-wrap gap-2">
                    {rawFiles.map((f) => (
                      <span key={f} className="px-2 py-1 rounded bg-white/5 border border-[#1f1f1f] text-[10px] font-bold text-slate-300 font-mono">
                        {f}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </section>

            {stats.length > 0 && (
              <section className="bg-black/40 border border-[#2f2f2f] rounded-lg p-5 sm:p-6">
                <h2 className="text-xs sm:text-sm font-extrabold text-white tracking-wider uppercase mb-4 border-l-[3px] border-[#E50914] pl-3">
                  Parameter Statistics
                </h2>
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#2f2f2f] text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                        <th className="py-2 pr-4">Parameter</th>
                        <th className="py-2 pr-4">Unit</th>
                        <th className="py-2 pr-4">Observations</th>
                        <th className="py-2 pr-4">Min</th>
                        <th className="py-2 pr-4">Max</th>
                        <th className="py-2 pr-4">Mean</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.map((s) => (
                        <tr key={s.parameter} className="border-b border-[#1a1a1a]">
                          <td className="py-2.5 pr-4 font-bold text-white uppercase">{s.parameter}</td>
                          <td className="py-2.5 pr-4 text-slate-400">{s.unit}</td>
                          <td className="py-2.5 pr-4 text-slate-300">{formatNumber(s.observations)}</td>
                          <td className="py-2.5 pr-4 text-slate-300">{s.min ?? '—'}</td>
                          <td className="py-2.5 pr-4 text-slate-300">{s.max ?? '—'}</td>
                          <td className="py-2.5 pr-4 text-slate-300">{s.mean ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {species.length > 0 && (
              <section className="bg-black/40 border border-[#2f2f2f] rounded-lg p-5 sm:p-6">
                <h2 className="text-xs sm:text-sm font-extrabold text-white tracking-wider uppercase mb-4 border-l-[3px] border-[#E50914] pl-3">
                  Fish Species
                </h2>
                <div className="flex flex-wrap gap-2">
                  {species.map((s) => (
                    <span key={s.species} className="px-2.5 py-1 rounded bg-white/5 border border-[#1f1f1f] text-[10px] font-bold text-slate-300">
                      🐟 {s.species}
                      {s.observations ? <span className="text-slate-500"> · {formatNumber(s.observations)}</span> : null}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="md:col-span-4 space-y-6">
            <section className="bg-black/40 border border-[#2f2f2f] rounded-lg p-5 sm:p-6">
              <h2 className="text-xs sm:text-sm font-extrabold text-white tracking-wider uppercase mb-4 border-l-[3px] border-[#E50914] pl-3">
                Provenance
              </h2>
              <dl className="space-y-3 text-xs">
                {[
                  ['Source', dataset.data_source?.name],
                  ['Repository', dataset.data_source?.kind],
                  ['DOI', dataset.doi],
                  ['Version', dataset.version],
                  ['License', dataset.license],
                  ['Published', dataset.published_date],
                  ['Collected', dataset.collection_start ? `${dataset.collection_start} → ${dataset.collection_end || 'ongoing'}` : '—'],
                  ['Imported Rows', dataset.row_count],
                  ['Verified By', dataset.verified_by],
                  ['Verified At', formatDateTime(dataset.verified_at)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between items-start gap-3 border-b border-[#1a1a1a] pb-2">
                    <dt className="text-slate-500 font-bold uppercase tracking-wider text-[9px] pt-0.5">{k}</dt>
                    <dd className="text-slate-200 font-semibold text-right break-all">{v || '—'}</dd>
                  </div>
                ))}
              </dl>
              {dataset.license_url && (
                <a
                  href={dataset.license_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-4 inline-block text-[10px] font-extrabold text-[#E50914] uppercase tracking-wider hover:underline"
                >
                  View License →
                </a>
              )}
              {dataset.source_url && (
                <a
                  href={dataset.source_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-2 block text-[10px] font-extrabold text-sky-400 uppercase tracking-wider hover:underline truncate"
                >
                  Source URL ↗
                </a>
              )}
            </section>

            <section className="bg-black/40 border border-[#2f2f2f] rounded-lg p-5 sm:p-6">
              <h2 className="text-xs sm:text-sm font-extrabold text-white tracking-wider uppercase mb-4 border-l-[3px] border-[#E50914] pl-3">
                Data Quality
              </h2>
              {Object.keys(quality).length === 0 ? (
                <p className="text-xs text-slate-500">No quality distribution recorded.</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(quality)
                    .filter(([k]) => k !== 'total')
                    .map(([status, count]) => {
                      const c = QUALITY_COLORS[status] || QUALITY_COLORS.VALID
                      const total = quality.total || Object.values(quality).reduce((a, b) => a + (Number(b) || 0), 0)
                      const pct = total > 0 ? ((Number(count) || 0) / total) * 100 : 0
                      return (
                        <div key={status}>
                          <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider mb-1">
                            <span className={c.text}>{status}</span>
                            <span className="text-slate-400">{formatNumber(count)} · {pct.toFixed(1)}%</span>
                          </div>
                          <div className="h-1.5 bg-[#2c2c2c] rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${c.bg} border ${c.border}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )
                    })}
                </div>
              )}
            </section>

            {dataset.authors?.length > 0 && (
              <section className="bg-black/40 border border-[#2f2f2f] rounded-lg p-5 sm:p-6">
                <h2 className="text-xs sm:text-sm font-extrabold text-white tracking-wider uppercase mb-3 border-l-[3px] border-[#E50914] pl-3">
                  Authors
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">{dataset.authors.join(', ')}</p>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function DetailNav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-[100] bg-[#141414]/95 border-b border-[#282828] backdrop-blur">
      <div className="flex items-center justify-between px-4 sm:px-8 md:px-12 py-4 max-w-[1600px] mx-auto">
        <Link to="/" className="flex items-center gap-1 py-2">
          <span className="text-2xl md:text-3xl font-black tracking-tighter text-[#E50914] uppercase font-sans select-none">
            AQUABLOOM<span className="text-white font-medium text-lg ml-0.5 tracking-normal lowercase">ai</span>
          </span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            to="/datasets"
            className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white"
          >
            Research Data
          </Link>
          <Link
            to="/login"
            className="px-4 py-2 bg-white hover:bg-white/80 text-black font-extrabold text-[10px] rounded uppercase tracking-wider transition-transform hover:scale-105 min-h-[44px] flex items-center"
          >
            Sign In
          </Link>
        </div>
      </div>
    </nav>
  )
}
