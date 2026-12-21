import React from 'react';
import { User } from 'lucide-react';

export default function PersonCardsBlock({ title, subtitle, members = [] }) {
  if (!members || members.length === 0) return null;

  return (
    <section className="py-8 bg-white border-y border-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {title && (
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                {subtitle}
              </p>
            )}
            <div className="w-12 h-1 bg-emerald-600 mx-auto mt-4 rounded-full"></div>
          </div>
        )}

        {members.length === 1 ? (
          (() => {
            const person = members[0];
            return (
              <div className="max-w-2xl mx-auto group bg-slate-50/70 hover:bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 hover:border-emerald-500/50 shadow-sm hover:shadow-xl transition duration-300 flex flex-col sm:flex-row items-center sm:items-center gap-6 sm:gap-8 text-center sm:text-left">
                <div className="w-36 h-44 sm:w-40 sm:h-52 rounded-2xl overflow-hidden bg-emerald-100 border-2 border-emerald-500/20 shadow-md shrink-0 flex items-center justify-center">
                  {person.photo ? (
                    <img
                      src={person.photo}
                      alt={person.name}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/placeholder-logo.svg';
                      }}
                    />
                  ) : (
                    <User className="w-14 h-14 text-emerald-600" />
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col items-center sm:items-start">
                  {person.group && (
                    <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full mb-2">
                      {person.group}
                    </span>
                  )}

                  <h3 className="font-extrabold text-slate-900 text-xl sm:text-2xl leading-tight mb-2">
                    {person.name}
                  </h3>

                  {person.role && (
                    <div className="text-xs sm:text-sm font-semibold text-emerald-700 bg-emerald-50 px-3.5 py-1 rounded-full border border-emerald-200/70 mb-2 leading-snug">
                      {person.role}
                    </div>
                  )}

                  {person.position && (
                    <p className="text-xs sm:text-sm text-slate-500 mb-4">
                      {person.position}
                    </p>
                  )}

                  {person.quote && (
                    <p className="text-xs sm:text-sm italic text-slate-600 bg-white px-4 py-3 rounded-2xl border border-slate-200/70 shadow-2xs w-full leading-relaxed">
                      &ldquo;{person.quote}&rdquo;
                    </p>
                  )}
                </div>
              </div>
            );
          })()
        ) : (
          <div
            className={`grid gap-6 ${
              members.length === 2
                ? 'grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto'
                : members.length === 3
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {members.map((person, idx) => (
              <div 
                key={idx}
                className="group bg-slate-50/70 hover:bg-white rounded-2xl p-5 border border-slate-200/80 hover:border-emerald-500/50 hover:shadow-xl hover:-translate-y-1 transition duration-300 flex flex-col items-center text-center"
              >
                <div className="w-28 h-36 rounded-xl overflow-hidden bg-emerald-100 border-2 border-emerald-500/20 shadow-sm mb-4 shrink-0 flex items-center justify-center">
                  {person.photo ? (
                    <img 
                      src={person.photo} 
                      alt={person.name} 
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/images/placeholder-logo.svg';
                      }}
                    />
                  ) : (
                    <User className="w-12 h-12 text-emerald-600" />
                  )}
                </div>

                <h3 className="font-bold text-slate-900 text-base leading-tight mb-1">
                  {person.name}
                </h3>
                
                {person.role && (
                  <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/60 mb-1.5 leading-snug">
                    {person.role}
                  </div>
                )}

                {person.position && (
                  <p className="text-xs text-slate-500 mb-2">
                    {person.position}
                  </p>
                )}

                {person.group && (
                  <span className="text-[11px] font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded mb-3">
                    {person.group}
                  </span>
                )}

                {person.quote && (
                  <p className="text-xs italic text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100 mt-auto w-full text-center">
                    &ldquo;{person.quote}&rdquo;
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
