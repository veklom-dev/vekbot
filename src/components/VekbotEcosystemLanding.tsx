import React, { useState } from "react";
import {
  VeklomActivityCue,
  VeklomEcosystemHeader,
  VeklomEcosystemSections,
  useVeklomLocale,
} from "../kit/VeklomEcosystemKit";
import { EDGE_API_BASE, getOrCreateMeterKey } from "../kit/veklom-ecosystem-kit.js";
import { simulationEngine } from "../core/simulationEngine";

interface VekbotEcosystemLandingProps {
  onOpenCockpit: () => void;
}

const VEKBOT_SCENARIOS = {
  quote: {
    labelEn: "$12 Spot Quote (Within Cap)",
    labelFr: "Cotation 12 $ (Dans le plafond)",
    amountUsd: 12,
    capUsd: 250,
    payload: '{"action":"coinbase_spot_quote","asset":"ETH-USD","amountUsd":12,"dailyCapUsd":250,"invariant":"dC==0"}',
    attack: false,
  },
  trade: {
    labelEn: "$45 Base USDC Settlement",
    labelFr: "Règlement USDC Base 45 $",
    amountUsd: 45,
    capUsd: 250,
    payload: '{"action":"base_usdc_settle","chainId":84532,"amountUsd":45,"fre902Sealed":true}',
    attack: false,
  },
  overspend: {
    labelEn: "$570 Overspend Breach (423 Revert)",
    labelFr: "Dépassement 570 $ (Blocage 423)",
    amountUsd: 570,
    capUsd: 250,
    payload: '{"action":"unbounded_treasury_drain","amountUsd":570,"dailyCapUsd":250,"expectedRevert":"HTTP_423"}',
    attack: true,
  },
} as const;

export function VekbotEcosystemLanding({ onOpenCockpit }: VekbotEcosystemLandingProps) {
  const [locale] = useVeklomLocale();
  const isFr = locale === "fr-CA";

  const [scenario, setScenario] = useState<keyof typeof VEKBOT_SCENARIOS>("quote");
  const [amountUsd, setAmountUsd] = useState<number>(12);
  const [payload, setPayload] = useState<string>(VEKBOT_SCENARIOS.quote.payload);
  const [running, setRunning] = useState(false);
  const [cueCondition, setCueCondition] = useState<"present" | "active" | "verified" | "failed">("present");
  const [output, setOutput] = useState<string>(
    isFr
      ? "Prêt. Testez une transaction gouvernée ou forcez un dépassement de plafond pour vérifier l’invariant ΔC ≡ 0 sur Cloudflare Edge."
      : "Ready. Test a governed agent spend or force a spend-cap breach to verify invariant ΔC ≡ 0 on Cloudflare Edge."
  );

  const capUsd = 250;
  const exceedsCap = amountUsd > capUsd;

  const executeConsequenceCheck = async (forceAttack?: boolean) => {
    setRunning(true);
    setCueCondition("active");
    const isAttack = forceAttack ?? (exceedsCap || VEKBOT_SCENARIOS[scenario].attack);
    if (isAttack) {
      simulationEngine.simulateOverspend();
    } else {
      simulationEngine.executeNormalTrade(amountUsd);
    }

    try {
      const meterKey = getOrCreateMeterKey();
      const res = await fetch(`${EDGE_API_BASE}/api/demo/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meterKey,
          product: "vekbot",
          action: isAttack ? "spend_cap_revert_423" : "consequence_firewall_allow",
          payload: JSON.stringify({ amountUsd, capUsd, exceedsCap: isAttack, detail: payload }),
          attackSimulation: isAttack,
        }),
      });
      const data = await res.json();
      window.dispatchEvent(new CustomEvent("veklom:entitlement", { detail: data }));

      if (res.status === 423) setCueCondition("failed");
      else if (res.ok) setCueCondition("verified");
      else setCueCondition("present");

      setOutput(
        JSON.stringify(
          {
            httpStatus: res.status,
            epistemicState: data.epistemicState,
            consequenceInvariant: isAttack ? "REVERTED_DELTA_C_ZERO" : "CAP_VERIFIED_EXECUTED",
            proposedSpendUsd: amountUsd,
            immutableCapUsd: capUsd,
            edgeColo: data.colo,
            payloadSha256: data.payloadSha256,
            receiptDigest: data.receiptDigest,
            meter: data.meter
              ? {
                  freeUsed: data.meter.freeUsed,
                  freeLimit: data.meter.freeLimit,
                  blockedCount: data.meter.blockedCount,
                  billedUsd: data.meter.billedUsd,
                }
              : null,
          },
          null,
          2
        )
      );
    } catch (err) {
      setCueCondition("failed");
      setOutput(err instanceof Error ? err.message : "Vekbot firewall verification failed.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="vk-scope min-h-screen bg-[#0B1219] text-white">
      <VeklomEcosystemHeader
        activeProduct="vekbot"
        productLabel="Vekbot"
        primaryCtaHref="#demo"
        primaryCtaLabel={isFr ? "Essayer la démo" : "Try Live Demo"}
      />

      <section id="demo" className="py-12 border-b border-[#1E3345] bg-[#0B1219]">
        <div className="vk-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-6 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="vk-badge vk-badge-cyan">
                  {isFr ? "PARE-FEU DE CONSÉQUENCES 3D · INVARIANT ΔC ≡ 0" : "3D CONSEQUENCE FIREWALL · ΔC ≡ 0"}
                </span>
                <VeklomActivityCue
                  kind="authority"
                  condition={cueCondition}
                  liveness="healthy"
                  showToken
                  domain="VEKBOT"
                />
              </div>

              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                {isFr
                  ? "VEKBOT — Poste de pilotage 3D des conséquences autonomes"
                  : "VEKBOT — 3D Autonomous Consequence Cockpit & Spend Firewall"}
              </h1>

              <p className="text-[#CBD5E1] text-base leading-relaxed">
                {isFr
                  ? "Pare-feu institutionnel et scène spatiale 3D imposant des plafonds de dépense immuables, une perte de trésorerie nulle, l’exportation FRE-902 et l’arrêt d’urgence instantané sur Base L2."
                  : "Institutional DeFi and agent consequence firewall enforcing immutable spend caps, zero treasury loss (ΔC ≡ 0), FRE-902 evidence export, and instant HTTP 423 reversibility on Base L2."}
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void executeConsequenceCheck()}
                  disabled={running}
                  className="vk-btn vk-btn-primary"
                >
                  {running
                    ? isFr
                      ? "Validation Edge..."
                      : "Evaluating Firewall..."
                    : isFr
                      ? "Évaluer la dépense sur Edge"
                      : "Evaluate Spend Firewall"}
                </button>
                <button type="button" onClick={onOpenCockpit} className="vk-btn">
                  {isFr ? "Lancer le poste de pilotage 3D complet →" : "Launch Full 3D Consequence Cockpit →"}
                </button>
                <a href="#downloads" className="vk-btn">
                  {isFr ? "Télécharger / CLI" : "Download / CLI"}
                </a>
                <a href="#join" className="vk-btn vk-btn-verified">
                  {isFr ? "S’inscrire et adhérer" : "Sign Up & Join"}
                </a>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="vk-stat-box">
                  <div className="vk-stat-label">{isFr ? "INVARIANT" : "INVARIANT"}</div>
                  <div className="vk-stat-val text-[#22D3EE]">ΔC ≡ 0</div>
                </div>
                <div className="vk-stat-box">
                  <div className="vk-stat-label">{isFr ? "PLAFOND QUOTIDIEN" : "DAILY CAP"}</div>
                  <div className="vk-stat-val">${capUsd} USD</div>
                </div>
                <div className="vk-stat-box">
                  <div className="vk-stat-label">{isFr ? "IMMUNITÉ 423" : "423 IMMUNITY"}</div>
                  <div className="vk-stat-val text-[#10B981]">$0.00</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 vk-card space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="vk-kicker" style={{ marginBottom: 0 }}>
                  {isFr ? "DÉMO INTERACTIVE EN DIRECT · VEKBOT.VEKLOM.COM" : "INTERACTIVE LIVE DEMO · VEKBOT.VEKLOM.COM"}
                </div>
                <span className="vk-badge vk-badge-cyan">vgpu.veklom.com/api/demo/execute</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {(Object.keys(VEKBOT_SCENARIOS) as Array<keyof typeof VEKBOT_SCENARIOS>).map((key) => {
                  const s = VEKBOT_SCENARIOS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setScenario(key);
                        setAmountUsd(s.amountUsd);
                        setPayload(s.payload);
                      }}
                      className={`vk-btn ${scenario === key ? "vk-btn-primary" : ""}`}
                      style={{ padding: "5px 10px", fontSize: "11.5px" }}
                    >
                      {isFr ? s.labelFr : s.labelEn}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="vk-stat-label block mb-1">
                    {isFr ? "Montant proposé (USD)" : "Proposed Spend (USD)"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    value={amountUsd}
                    onChange={(e) => setAmountUsd(Number(e.target.value) || 1)}
                    className="vk-input"
                  />
                </div>
                <div className="vk-stat-box" style={{ padding: "8px 12px" }}>
                  <div className="vk-stat-label">{isFr ? "STATUT DU PLAFOND" : "CAP CHECK"}</div>
                  <div className={`vk-stat-val ${exceedsCap ? "text-[#EF4444]" : "text-[#10B981]"}`} style={{ fontSize: "13px" }}>
                    {exceedsCap ? `EXCEEDS $${capUsd} → HTTP 423` : `WITHIN $${capUsd} → ALLOW`}
                  </div>
                </div>
              </div>

              <div>
                <label className="vk-stat-label block mb-1">
                  {isFr ? "Intention d’exécution / Charge" : "Execution Intent / Payload"}
                </label>
                <textarea
                  rows={2}
                  value={payload}
                  onChange={(e) => setPayload(e.target.value)}
                  className="vk-input"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void executeConsequenceCheck(false)}
                  disabled={running}
                  className="vk-btn vk-btn-primary"
                >
                  {isFr ? "Exécuter ($45 / Plafond)" : "Execute Governed Spend"}
                </button>
                <button
                  type="button"
                  onClick={() => void executeConsequenceCheck(true)}
                  disabled={running}
                  className="vk-btn vk-btn-danger"
                >
                  {isFr ? "Simuler dépassement (423 · $0.00)" : "Force $570 Revert (423 · $0.00)"}
                </button>
              </div>

              <div>
                <div className="vk-stat-label mb-1">
                  {isFr ? "Décision du pare-feu et compteur D1" : "Firewall Verdict & D1 Edge Meter"}
                </div>
                <pre className="vk-console">{output}</pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      <VeklomEcosystemSections
        activeProduct="vekbot"
        productLabel="Vekbot"
        repo="vekbot"
        packageName="@veklom/vekbot"
        cliCommand="git clone https://github.com/veklom-dev/vekbot.git"
        quickstartCmd="npm install && npm run build"
      />
    </div>
  );
}
