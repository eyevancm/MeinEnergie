import { useState, useEffect, useCallback } from "react";

export function useConsumptionData({ days, granularity, cfeThreshold, providerId }) {
  const [data, setData] = useState(null);
  const [ceiling, setCeiling] = useState(null);
  const [cfe, setCfe] = useState(null);
  const [benchmarks, setBenchmarks] = useState(null);
  const [cost, setCost] = useState(null);
  const [prices, setPrices] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const consumption = await fetch(
        `/api/consumption?days=${days}&granularity=${granularity}`
      ).then(r => r.json());
      setData(consumption);

      const [bm, costRes, ceilRes, cfeRes, priceRes] = await Promise.allSettled([
        fetch(`/api/benchmarks?days=${days}`).then(r => r.json()),
        fetch(`/api/cost?days=${days}${providerId ? `&provider_id=${providerId}` : ""}`).then(r => r.json()),
        fetch(`/api/carbon/ceiling?days=${days}`).then(r => r.json()),
        fetch(`/api/carbon/cfe-score?days=${days}&threshold=${cfeThreshold}&granularity=${granularity}`).then(r => r.json()),
        fetch(`/api/prices?days=${days}`).then(r => r.json()),
      ]);

      setBenchmarks(bm.status === "fulfilled" ? bm.value : null);
      setCost(costRes.status === "fulfilled" ? costRes.value : null);
      setCeiling(ceilRes.status === "fulfilled" ? ceilRes.value : null);
      setCfe(cfeRes.status === "fulfilled" ? cfeRes.value : null);
      setPrices(priceRes.status === "fulfilled" ? priceRes.value : null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [days, granularity, cfeThreshold, providerId]);

  useEffect(() => { load(); }, [load]);

  return { data, ceiling, cfe, benchmarks, cost, prices, loading, error, reload: load };
}
