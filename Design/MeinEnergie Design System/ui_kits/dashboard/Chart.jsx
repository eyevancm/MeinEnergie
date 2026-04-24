// MeinEnergie UI Kit — chart with kWh bars + CO₂ line + € line (dual-axis)

function ConsumptionChart({ granularity = "day", domain = "electricity", showPV = false, showCO2 = true, showEUR = true, rangeDays = 1 }) {
  // Synthetic 15-min or daily series depending on granularity
  const data = useMemo(() => {
    const rng = (seed) => { let s = seed; return () => { s = (s*9301+49297) % 233280; return s/233280; }; };
    const r = rng(domain.length + granularity.length + rangeDays);
    const carbonBase = domain === "electricity" ? 152 : domain === "transport" ? 120 : 210;
    const priceBase  = domain === "electricity" ? 0.28 : domain === "transport" ? 0.12 : 0.09;

    if (granularity === "day") {
      return Array.from({ length: 96 }, (_, i) => {
        const hr = i / 4;
        const base = 0.18 + 0.04 * Math.sin(i / 8);
        const morning = hr >= 6.5 && hr <= 9 ? 0.42 * Math.exp(-Math.pow((hr - 7.5) / 0.9, 2)) : 0;
        const evening = hr >= 17 && hr <= 22 ? 0.62 * Math.exp(-Math.pow((hr - 19.5) / 1.4, 2)) : 0;
        const noise = (r() - 0.5) * 0.08;
        const kwh = Math.max(0.04, base + morning + evening + noise);
        // grid carbon intensity: low midday (solar), high evening peak
        const gCO2 = carbonBase * (0.55 + 0.9 * Math.exp(-Math.pow((hr - 19) / 2.5, 2)) + 0.15 * Math.sin(i / 20));
        // spot price: peaks with evening
        const eurPerKwh = priceBase * (0.7 + 1.1 * Math.exp(-Math.pow((hr - 19) / 3, 2)) + (r() - 0.5) * 0.08);
        return { kwh, kgCO2: kwh * gCO2 / 1000, eur: kwh * eurPerKwh };
      });
    }
    if (granularity === "week") {
      const base = [3.8, 4.1, 3.9, 4.3, 5.6, 7.2, 6.8];
      return base.map((kwh, i) => ({
        kwh,
        kgCO2: kwh * (carbonBase + (i > 4 ? 20 : 0)) / 1000,
        eur: kwh * priceBase * (1 + (i > 4 ? 0.1 : 0)),
      }));
    }
    return Array.from({ length: 30 }, (_, i) => {
      const kwh = 3.2 + Math.sin(i / 4) * 0.7 + r() * 0.9;
      return {
        kwh,
        kgCO2: kwh * (carbonBase + (r() - 0.5) * 30) / 1000,
        eur: kwh * priceBase * (1 + (r() - 0.5) * 0.15),
      };
    });
  }, [granularity, domain, rangeDays]);

  const pv = granularity === "day" && showPV
    ? Array.from({ length: 96 }, (_, i) => {
        const hr = i / 4;
        return hr > 7 && hr < 20 ? 1.1 * Math.exp(-Math.pow((hr - 13) / 3.2, 2)) : 0;
      })
    : null;

  const w = 820, h = 300, padL = 54, padR = 54, padT = 26, padB = 40;
  const innerW = w - padL - padR, innerH = h - padT - padB;

  const kwhArr = data.map(d => d.kwh);
  const co2Arr = data.map(d => d.kgCO2);
  const eurArr = data.map(d => d.eur);

  const kwhMax = Math.max(...kwhArr, ...(pv || [0])) * 1.15;
  const rightMax = Math.max(
    showCO2 ? Math.max(...co2Arr) : 0,
    showEUR ? Math.max(...eurArr) : 0,
  ) * 1.25 || 1;

  const colors = { electricity: "#449d9e", transport: "#64526c", heating: "#ed4200" };
  const color = colors[domain];
  const CO2_COLOR = "#ff5c00";
  const EUR_COLOR = "#245170";

  const xAt = (i) => padL + (i / (data.length - 1)) * innerW;
  const yLeft = (v) => padT + innerH - (v / kwhMax) * innerH;
  const yRight = (v) => padT + innerH - (v / rightMax) * innerH;
  const barW = Math.max(1, innerW / data.length * 0.72);

  const xLabels = granularity === "day" ? ["00", "06", "12", "18", "24"]
                : granularity === "week" ? ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]
                : ["1","5","10","15","20","25","30"];
  const xLabelIdx = granularity === "day" ? [0, 24, 48, 72, 95]
                : granularity === "week" ? [0,1,2,3,4,5,6]
                : [0, 4, 9, 14, 19, 24, 29];

  const yTicks = 4;
  const niceKwhMax = Math.ceil(kwhMax * 10) / 10;
  const niceRightMax = rightMax < 1 ? Math.ceil(rightMax * 100) / 100 : Math.ceil(rightMax * 10) / 10;

  const linePath = (arr, yFn) =>
    arr.map((v, i) => `${i === 0 ? "M" : "L"} ${xAt(i).toFixed(1)} ${yFn(v).toFixed(1)}`).join(" ");

  return (
    <div>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ display: "block" }}>
        {/* Grid lines */}
        {Array.from({ length: yTicks + 1 }, (_, i) => {
          const y = padT + (innerH / yTicks) * i;
          const leftVal = (niceKwhMax * (yTicks - i) / yTicks).toFixed(1);
          const rightVal = niceRightMax < 1
            ? (niceRightMax * (yTicks - i) / yTicks).toFixed(2)
            : (niceRightMax * (yTicks - i) / yTicks).toFixed(1);
          return (
            <g key={i}>
              <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="#e5e5e5" strokeWidth={1} />
              <text x={padL - 10} y={y + 4} textAnchor="end" fontFamily="ui-monospace, Menlo, monospace" fontSize="10" fill="#7a7a7a">{leftVal}</text>
              {(showCO2 || showEUR) && (
                <text x={w - padR + 10} y={y + 4} textAnchor="start" fontFamily="ui-monospace, Menlo, monospace" fontSize="10" fill="#7a7a7a">{rightVal}</text>
              )}
            </g>
          );
        })}

        {/* PV area */}
        {pv && (
          <path d={`M ${xAt(0)} ${yLeft(0)} ` + pv.map((v, i) => `L ${xAt(i)} ${yLeft(v)}`).join(" ") + ` L ${xAt(pv.length - 1)} ${yLeft(0)} Z`}
                fill="#ffac8a" opacity={0.28} />
        )}

        {/* Bars — kWh */}
        {data.map((d, i) => (
          <rect key={i}
            x={xAt(i) - barW / 2}
            y={yLeft(d.kwh)}
            width={barW}
            height={innerH - (yLeft(d.kwh) - padT)}
            fill={color}
            opacity={granularity === "day" && (i / 4) >= 17 && (i / 4) <= 22 ? 1 : 0.78}
            rx={1}
          />
        ))}

        {/* CO₂ line + fill */}
        {showCO2 && (
          <g>
            <path
              d={linePath(co2Arr, yRight) + ` L ${xAt(data.length - 1)} ${padT + innerH} L ${xAt(0)} ${padT + innerH} Z`}
              fill={CO2_COLOR} opacity="0.10"
            />
            <path d={linePath(co2Arr, yRight)} fill="none" stroke={CO2_COLOR} strokeWidth="2" />
            {granularity !== "day" && co2Arr.map((v, i) => (
              <circle key={i} cx={xAt(i)} cy={yRight(v)} r="2.5" fill={CO2_COLOR} />
            ))}
          </g>
        )}

        {/* € line */}
        {showEUR && (
          <g>
            <path d={linePath(eurArr, yRight)} fill="none" stroke={EUR_COLOR} strokeWidth="2" strokeDasharray="4 3" />
            {granularity !== "day" && eurArr.map((v, i) => (
              <circle key={i} cx={xAt(i)} cy={yRight(v)} r="2.5" fill={EUR_COLOR} />
            ))}
          </g>
        )}

        {/* X labels */}
        {xLabelIdx.map((idx, i) => (
          <text key={i} x={xAt(idx)} y={h - 12} textAnchor="middle"
                fontFamily="Montserrat" fontSize="10" fontWeight="600"
                letterSpacing="0.12em" fill="#7a7a7a">{xLabels[i]}</text>
        ))}

        {/* Left axis label */}
        <text x={14} y={padT + innerH / 2} transform={`rotate(-90, 14, ${padT + innerH / 2})`} textAnchor="middle"
              fontFamily="Montserrat" fontSize="10" fontWeight="600" letterSpacing="0.14em" fill={color}>
          kWh
        </text>
        {/* Right axis label */}
        {(showCO2 || showEUR) && (
          <text x={w - 14} y={padT + innerH / 2} transform={`rotate(90, ${w - 14}, ${padT + innerH / 2})`} textAnchor="middle"
                fontFamily="Montserrat" fontSize="10" fontWeight="600" letterSpacing="0.14em" fill="#7a7a7a">
            kgCO₂ {showCO2 && showEUR ? "/ €" : showEUR ? "€" : ""}
          </text>
        )}

        {/* Peak marker on day view */}
        {granularity === "day" && (
          <g>
            <line x1={xAt(78)} x2={xAt(78)} y1={padT} y2={padT + innerH} stroke="#c63253" strokeDasharray="3 3" strokeWidth={1} />
            <rect x={xAt(78) - 36} y={padT - 2} width={72} height={16} fill="#c63253" rx={3} />
            <text x={xAt(78)} y={padT + 9} textAnchor="middle" fontFamily="Montserrat" fontSize="9"
                  fontWeight="600" letterSpacing="0.10em" fill="#fff">PEAK 19:30</text>
          </g>
        )}
      </svg>
      {/* Legend */}
      <div style={{ display: "flex", gap: 20, marginTop: 10, fontFamily: "Hind Madurai", fontSize: 12, color: "#525252", flexWrap: "wrap" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 12, height: 10, background: color, borderRadius: 2 }} />
          kWh (left axis)
        </span>
        {showCO2 && (
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 16, height: 2, background: CO2_COLOR }} />
            kgCO₂ (right)
          </span>
        )}
        {showEUR && (
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <svg width="16" height="4"><line x1="0" y1="2" x2="16" y2="2" stroke={EUR_COLOR} strokeWidth="2" strokeDasharray="4 3" /></svg>
            € (right)
          </span>
        )}
        {showPV && (
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 12, height: 10, background: "#ffac8a", borderRadius: 2, opacity: 0.5 }} />
            PV generation
          </span>
        )}
      </div>
    </div>
  );
}

Object.assign(window, { ConsumptionChart });
