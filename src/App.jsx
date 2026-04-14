import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, ArrowRight, User } from 'lucide-react';
import './index.css';

const IS_PROD = import.meta.env.PROD;

const API_URL_PARTICIPANTES = IS_PROD
  ? '/api/onpe?endpoint=participantes&idEleccion=10&tipoFiltro=eleccion'
  : '/api-onpe/participantes?idEleccion=10&tipoFiltro=eleccion';

const API_URL_TOTALES = IS_PROD
  ? '/api/onpe?endpoint=totales&idEleccion=10&tipoFiltro=eleccion'
  : '/api-onpe/totales?idEleccion=10&tipoFiltro=eleccion';

const POLLING_INTERVAL = 10_000;

// Utilidades
const fmt = (n) => Number(n).toLocaleString('es-PE');
const fmtPct = (p) => `${Number(p).toFixed(3)}%`; 
const shortName = (name = '') => {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 2) return name;
  return parts.slice(0, 3).join(' ');
};

const getCandidateImg = (dni) => `https://resultadoelectoral.onpe.gob.pe/assets/img-reales/candidatos/${dni}.jpg`;
const getPartyImg = (codigo) => `https://resultadoelectoral.onpe.gob.pe/assets/img-reales/partidos/${String(codigo).padStart(8, '0')}.jpg`;

/**
 * Animated Number Component
 * Anima la transición del número cuando los votos cambian en tiempo real.
 */
function AnimatedNumber({ value }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let startTimestamp = null;
    const duration = 1000; // 1 segundo de animación
    const startValue = displayValue;
    const endValue = value;

    if (startValue === endValue) return;

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      
      // Función de easing easeOutExpo
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      
      setDisplayValue(Math.floor(startValue + (endValue - startValue) * easeProgress));
      
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    
    window.requestAnimationFrame(step);
  }, [value]); // Solo se dispara si el value real cambia

  return <span>{fmt(displayValue)}</span>;
}

function FallbackImage({ src, alt, className, type }) {
  const [error, setError] = useState(false);
  
  if (error) {
    return (
      <div className={`bg-slate-100 flex items-center justify-center text-slate-400 ${className}`}>
        {type === 'person' ? <User size={className?.includes('w-24') ? 40 : 20} /> : <div className="font-bold text-[10px]">LOGO</div>}
      </div>
    );
  }

  return (
    <img 
      src={src} 
      alt={alt}
      onError={() => setError(true)}
      className={`object-cover ${className}`}
    />
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-6 max-w-6xl mx-auto w-full">
      <div className="h-32 bg-slate-200 rounded-xl" />
      <div className="h-80 bg-slate-200 rounded-3xl" />
      <div className="h-96 bg-slate-200 rounded-xl" />
    </div>
  );
}

export default function App() {
  const [candidates, setCandidates] = useState([]);
  const [previousRanks, setPreviousRanks] = useState({});
  const [totales, setTotales] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchResults = useCallback(async () => {
    try {
      const [resParticipantes, resTotales] = await Promise.all([
        fetch(API_URL_PARTICIPANTES),
        fetch(API_URL_TOTALES)
      ]);

      if (!resParticipantes.ok || !resTotales.ok) throw new Error('Network error');

      const jsonParticipantes = await resParticipantes.json();
      const jsonTotales = await resTotales.json();

      if (jsonParticipantes.success && Array.isArray(jsonParticipantes.data)) {
        const sorted = [...jsonParticipantes.data].sort(
          (a, b) => b.totalVotosValidos - a.totalVotosValidos
        );
        
        setCandidates(prev => {
          if (prev.length > 0) {
            const ranks = {};
            prev.forEach((c, idx) => { ranks[c.codigoAgrupacionPolitica] = idx; });
            setPreviousRanks(ranks);
          }
          return sorted;
        });
        
        if (jsonTotales.success && jsonTotales.data) {
          setTotales(jsonTotales.data);
          const date = new Date(jsonTotales.data.fechaActualizacion);
          setLastUpdated(
            date.toLocaleTimeString('es-PE', {
              hour: '2-digit', minute: '2-digit', second: '2-digit'
            })
          );
        }
        setError(false);
      }
    } catch (err) {
      console.error('[ONPE fetch error]', err);
      setError(true);
    } finally {
      if (loading) setLoading(false);
    }
  }, [loading]);

  useEffect(() => {
    fetchResults();
    const id = setInterval(fetchResults, POLLING_INTERVAL);
    return () => clearInterval(id);
  }, [fetchResults]);

  const firstPlace = candidates[0] ?? null;
  const secondPlace = candidates[1] ?? null;
  const thirdPlace = candidates[2] ?? null;
  const rest = candidates.slice(3);

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 font-sans selection:bg-blue-200 selection:text-blue-900 pb-20">
      
      {/* ─── ONPE HEADER ─── */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="w-full h-1.5 bg-gradient-to-r from-red-600 via-red-500 to-red-600"></div>
        <div className="max-w-6xl mx-auto px-4 lg:px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-[#00458f] text-white flex items-center justify-center font-black text-xl rounded">
               O
             </div>
             <div>
               <h1 className="text-xl font-bold tracking-tight text-[#003770] leading-none uppercase">
                 Presentación de Resultados
               </h1>
               <p className="text-[11px] font-semibold text-slate-500 tracking-wider uppercase mt-1">
                 Elecciones Generales 2026
               </p>
             </div>
          </div>
          
          <div className="flex items-center gap-4 bg-slate-50 px-4 py-2 border border-slate-200 rounded-lg">
            <div className="flex items-center gap-2">
              <span className={`relative flex h-2.5 w-2.5`}>
                {!error && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />}
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${error ? 'bg-slate-400' : 'bg-red-500'}`} />
              </span>
              <span className="text-sm font-semibold text-slate-700">
                {error ? 'Conexión Perdida' : 'Datos Oficiales'}
              </span>
            </div>
            {lastUpdated && (
              <span className="text-sm font-bold text-[#00458f] pl-4 ml-2 border-l border-slate-300 tabular-nums tracking-tight">
                {lastUpdated}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* ─── MAIN CONTENT ─── */}
      <main className="max-w-6xl mx-auto px-4 lg:px-8 py-10">
        {loading ? (
          <Skeleton />
        ) : (
          <div className="space-y-10">
            
            {/* ── GLOBAL STATS ── */}
            {totales && (
              <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 grid grid-cols-1 md:grid-cols-2 gap-8 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                <div className="flex items-center justify-center md:justify-start gap-6">
                   <div className="w-16 h-16 shrink-0 relative">
                      <svg viewBox="0 0 36 36" className="w-full h-full text-blue-50 drop-shadow-sm">
                        <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                        <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#00458f" strokeWidth="4" strokeDasharray={`${totales.actasContabilizadas}, 100`} />
                      </svg>
                   </div>
                   <div className="flex-1">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Actas Contabilizadas</p>
                      <h2 className="text-3xl font-black text-[#003770] tabular-nums">{fmtPct(totales.actasContabilizadas)}</h2>
                      <div className="flex flex-col mt-2 space-y-1">
                        <div className="flex justify-between items-center text-xs font-semibold text-slate-500 bg-slate-50 px-2 py-1 rounded">
                          <span>Procesadas:</span>
                          <span className="text-slate-700">{fmt(totales.contabilizadas)}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs font-semibold text-slate-500 bg-slate-50 px-2 py-1 rounded">
                          <span>Espera/Faltantes:</span>
                          <span className="text-red-500">{fmt(totales.totalActas - totales.contabilizadas)}</span>
                        </div>
                      </div>
                   </div>
                </div>

                <div className="flex items-center justify-center md:justify-start gap-6 pt-6 md:pt-0 pl-0 md:pl-8">
                   <div className="w-16 h-16 shrink-0">
                      <svg viewBox="0 0 36 36" className="w-full h-full text-emerald-50 drop-shadow-sm">
                        <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                        <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#059669" strokeWidth="4" strokeDasharray={`${totales.participacionCiudadana}, 100`} />
                      </svg>
                   </div>
                   <div className="flex-1">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Participación Ciudadana</p>
                      <h2 className="text-3xl font-black text-[#003770] tabular-nums">{fmtPct(totales.participacionCiudadana)}</h2>
                      
                      <div className="flex flex-col mt-2 space-y-1">
                        <div className="flex justify-between items-center text-xs font-semibold text-slate-500 bg-emerald-50 px-2 py-1 rounded">
                          <span>Contabilizados:</span>
                          <span className="text-emerald-700">{fmt(totales.totalVotosEmitidos)}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs font-semibold text-slate-500 bg-orange-50 px-2 py-1 rounded">
                          <span>Votos Faltantes (Proyección):</span>
                          <span className="text-orange-600">
                             ~{fmt(Math.round((totales.totalActas - totales.contabilizadas) * (totales.contabilizadas > 0 ? (totales.totalVotosEmitidos / totales.contabilizadas) : 0)))}
                          </span>
                        </div>
                      </div>

                   </div>
                </div>
              </section>
            )}

            {/* ── 1ST PLACE (SECURED) ── */}
            {firstPlace && (
              <section className="bg-gradient-to-br from-[#003770] to-[#005cbb] rounded-2xl shadow-lg border border-[#002f60] p-6 lg:p-10 text-white relative flex flex-col md:flex-row items-center justify-between gap-8">
                
                <div className="flex items-center flex-col md:flex-row gap-6 md:w-1/2">
                   {/* Candidato Foto + Logo */}
                   <div className="relative shrink-0">
                     <FallbackImage 
                        src={getCandidateImg(firstPlace.dniCandidato)} 
                        alt={firstPlace.nombreCandidato} 
                        type="person"
                        className="w-32 h-32 md:w-36 md:h-36 rounded-2xl object-cover border-4 border-white shadow-xl bg-slate-200"
                     />
                     <div className="absolute -bottom-3 -right-3 w-14 h-14 bg-white rounded-xl p-1 shadow-lg border border-slate-100">
                        <FallbackImage 
                          src={getPartyImg(firstPlace.codigoAgrupacionPolitica)} 
                          alt="Logo" 
                          type="logo"
                          className="w-full h-full rounded-lg object-contain" 
                        />
                     </div>
                   </div>

                   <div className="text-center md:text-left mt-2 md:mt-0">
                      <div className="inline-flex items-center gap-1.5 bg-yellow-400 text-yellow-900 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md mb-3 shadow-sm">
                        <ShieldCheck size={14} /> Asegurado en Segunda Vuelta
                      </div>
                      <h3 className="text-2xl md:text-3xl font-black leading-tight tracking-tight drop-shadow">
                        {firstPlace.nombreCandidato}
                      </h3>
                      <p className="text-[#99c4ff] text-sm font-bold uppercase tracking-widest mt-2 drop-shadow-sm">
                        {firstPlace.nombreAgrupacionPolitica}
                      </p>
                   </div>
                </div>
                
                <div className="text-center md:text-right bg-black/20 p-6 rounded-2xl backdrop-blur-sm border border-white/10 w-full md:w-auto">
                   <p className="text-5xl lg:text-6xl font-black tabular-nums tracking-tighter drop-shadow-md">
                     {fmtPct(firstPlace.porcentajeVotosValidos)}
                   </p>
                   <p className="text-[#99c4ff] text-base font-medium mt-2">
                     <span className="font-bold text-white">{fmt(firstPlace.totalVotosValidos)}</span> votos válidos
                   </p>
                </div>
              </section>
            )}

            {/* ── BATTLE FOR THE 2ND ROUND (CLEAN CARD) ── */}
            {secondPlace && thirdPlace && (
              <section className="mt-16">
                
                {/* Title */}
                <div className="text-center mb-8">
                  <h2 className="inline-block relative text-2xl md:text-3xl font-black text-[#003770] uppercase tracking-tight">
                    Disputa por el Último Cupo
                    <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-red-600 rounded-full"></div>
                  </h2>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 lg:p-10 relative">
                  
                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-8 lg:gap-12">
                    
                    {/* 2ND PLACE */}
                    <div className="flex flex-col items-center text-center bg-slate-50 border border-slate-200 rounded-2xl p-8 relative">
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#00458f] text-white text-[10px] font-bold px-4 py-1.5 rounded-full uppercase tracking-widest shadow-sm border border-[#003770]">
                        Actualmente 2do Lugar
                      </div>
                      
                      <div className="relative mb-6 mt-4">
                         <FallbackImage 
                            src={getCandidateImg(secondPlace.dniCandidato)} 
                            alt={secondPlace.nombreCandidato} 
                            type="person"
                            className="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover border-4 border-white shadow-md bg-slate-200"
                         />
                         <div className="absolute -bottom-2 -right-2 w-14 h-14 bg-white rounded-xl p-1 shadow-md border border-slate-200">
                           <FallbackImage src={getPartyImg(secondPlace.codigoAgrupacionPolitica)} alt="Logo" type="logo" className="w-full h-full rounded-lg object-contain" />
                         </div>
                      </div>
                      
                      <h3 className="text-2xl font-black text-[#003770] leading-tight">
                        {shortName(secondPlace.nombreCandidato)}
                      </h3>
                      <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1 mb-5 line-clamp-1 max-w-[250px]" title={secondPlace.nombreAgrupacionPolitica}>
                        {secondPlace.nombreAgrupacionPolitica}
                      </p>
                      
                      <div className="w-full pt-5 border-t border-slate-200 flex flex-col items-center">
                        <p className="text-4xl font-black text-[#003770] tabular-nums tracking-tight">
                          {fmtPct(secondPlace.porcentajeVotosValidos)}
                        </p>
                        <p className="text-slate-600 font-semibold mt-1">
                          {fmt(secondPlace.totalVotosValidos)} votos
                        </p>
                      </div>
                    </div>

                    {/* DIFFERENCE BOX */}
                    <div className="flex flex-col items-center justify-center -my-4 lg:my-0 relative z-10 w-full max-w-[280px] mx-auto">
                       <div className="w-full bg-white border-y-4 border-red-600 rounded-2xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.12)] text-center">
                         <span className="block text-red-600 font-bold text-[10px] uppercase tracking-widest mb-2">
                           Diferencia de Votos
                         </span>
                         <span className="block text-5xl font-black text-slate-800 tabular-nums tracking-tighter mb-2 transition-colors duration-500 data-[changing=true]:text-red-600">
                           <AnimatedNumber value={secondPlace.totalVotosValidos - thirdPlace.totalVotosValidos} />
                         </span>
                         <span className="block text-slate-500 font-medium text-[11px] uppercase tracking-widest border-t border-slate-100 pt-3">
                           Separan el pase a 2da vuelta
                         </span>
                       </div>
                    </div>

                    {/* 3RD PLACE */}
                    <div className="flex flex-col items-center text-center bg-white border border-slate-200 rounded-2xl p-8 relative shadow-sm">
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-slate-200 text-slate-600 text-[10px] font-bold px-4 py-1.5 rounded-full uppercase tracking-widest shadow-sm">
                        3er Lugar
                      </div>
                      
                      <div className="relative mb-6 mt-4">
                         <FallbackImage 
                            src={getCandidateImg(thirdPlace.dniCandidato)} 
                            alt={thirdPlace.nombreCandidato} 
                            type="person"
                            className="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover border-4 border-slate-50 shadow-md bg-slate-200 grayscale-[15%]"
                         />
                         <div className="absolute -bottom-2 -right-2 w-14 h-14 bg-white rounded-xl p-1 shadow-md border border-slate-200">
                           <FallbackImage src={getPartyImg(thirdPlace.codigoAgrupacionPolitica)} alt="Logo" type="logo" className="w-full h-full rounded-lg object-contain" />
                         </div>
                      </div>
                      
                      <h3 className="text-2xl font-bold text-slate-700 leading-tight">
                        {shortName(thirdPlace.nombreCandidato)}
                      </h3>
                      <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1 mb-5 line-clamp-1 max-w-[250px]" title={thirdPlace.nombreAgrupacionPolitica}>
                        {thirdPlace.nombreAgrupacionPolitica}
                      </p>
                      
                      <div className="w-full pt-5 border-t border-slate-100 flex flex-col items-center">
                        <p className="text-4xl font-black text-slate-700 tabular-nums tracking-tight">
                          {fmtPct(thirdPlace.porcentajeVotosValidos)}
                        </p>
                        <p className="text-slate-500 font-semibold mt-1">
                          {fmt(thirdPlace.totalVotosValidos)} votos
                        </p>
                      </div>
                    </div>

                  </div>
                </div>
              </section>
            )}

            {/* ── DATATABLE FULL WIDTH ── */}
            {rest.length > 0 && (
              <section className="pt-8 w-full overflow-hidden">
                 <div className="flex items-center gap-3 mb-6">
                   <div className="w-1.5 h-6 bg-[#00458f] rounded-full"></div>
                   <h2 className="text-xl font-black text-[#003770] uppercase tracking-wide">
                     Resto de Posiciones
                   </h2>
                </div>

                <div className="bg-white shadow-md border border-slate-200 rounded-2xl w-full overflow-hidden">
                   <div className="overflow-x-auto w-full">
                     <table className="w-full text-left min-w-[600px] lg:min-w-full">
                        <thead>
                          <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                            <th className="px-4 md:px-6 py-4 w-16 text-center">Pos</th>
                            <th className="px-4 md:px-6 py-4">Agrupación Política</th>
                            <th className="px-4 md:px-6 py-4">Candidato Presidencial</th>
                            <th className="px-4 md:px-6 py-4 text-right">Votos</th>
                            <th className="px-4 md:px-6 py-4 text-center">% Válidos</th>
                            <th className="px-4 md:px-6 py-4 text-right border-l border-slate-200 bg-red-50/30">
                              <span className="text-red-500">Brecha al 2°</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100/80">
                          {rest.map((c, idx) => {
                            const rank = idx + 4;
                            const prevIdx = previousRanks[c.codigoAgrupacionPolitica];
                            const oldRank = prevIdx !== undefined ? prevIdx + 1 : rank;
                            const rankDiff = oldRank - rank; // Positive if went up
                            
                            const gap = (secondPlace?.totalVotosValidos ?? 0) - c.totalVotosValidos;
                            return (
                              <tr key={c.codigoAgrupacionPolitica} className="hover:bg-blue-50/40 transition-colors group">
                                <td className="px-4 md:px-6 py-4 text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100 text-slate-500 font-black text-sm">
                                      {rank}
                                    </span>
                                    {rankDiff > 0 && <span className="text-emerald-500 font-bold text-xs" title="Subió">▲</span>}
                                    {rankDiff < 0 && <span className="text-red-500 font-bold text-xs" title="Bajó">▼</span>}
                                    {rankDiff === 0 && <span className="text-slate-300 font-bold text-xs" title="Mantiene">-</span>}
                                  </div>
                                </td>
                                
                                <td className="px-4 md:px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 md:w-10 md:h-10 rounded border border-slate-200 shadow-sm overflow-hidden bg-white shrink-0">
                                      <FallbackImage 
                                        src={getPartyImg(c.codigoAgrupacionPolitica)} 
                                        alt={c.nombreAgrupacionPolitica} 
                                        type="logo"
                                      />
                                    </div>
                                    <p className="text-xs md:text-sm font-bold text-[#003770] max-w-[120px] md:max-w-[200px] truncate" title={c.nombreAgrupacionPolitica}>
                                      {c.nombreAgrupacionPolitica}
                                    </p>
                                  </div>
                                </td>
                                
                                <td className="px-4 md:px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <FallbackImage 
                                        src={getCandidateImg(c.dniCandidato)} 
                                        alt={c.nombreCandidato} 
                                        type="person"
                                        className="w-8 h-8 rounded-full border border-slate-200 object-cover shrink-0"
                                    />
                                    <p className="text-xs md:text-sm font-semibold text-slate-700 max-w-[120px] md:max-w-[200px] truncate" title={c.nombreCandidato}>
                                      {shortName(c.nombreCandidato)}
                                    </p>
                                  </div>
                                </td>
                                
                                <td className="px-4 md:px-6 py-4 text-right">
                                  <span className="text-xs md:text-sm font-black text-slate-800 tabular-nums">
                                    {fmt(c.totalVotosValidos)}
                                  </span>
                                </td>
                                
                                <td className="px-4 md:px-6 py-4 text-center">
                                  <span className="text-xs md:text-sm font-black text-[#005cbb] tabular-nums bg-blue-50 px-2 py-1 md:px-3 md:py-1.5 rounded-lg border border-blue-100 whitespace-nowrap">
                                    {fmtPct(c.porcentajeVotosValidos)}
                                  </span>
                                </td>
                                
                                <td className="px-4 md:px-6 py-4 text-right border-l border-slate-50 group-hover:border-slate-200 bg-slate-50/30 group-hover:bg-red-50/50 transition-colors">
                                  <span className="text-xs md:text-sm font-black tabular-nums text-red-600">
                                    -{fmt(gap)}
                                  </span>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                     </table>
                   </div>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

    </div>
  );
}
