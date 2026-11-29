import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

/**
 * Real-Time Deal Subscriptions & Live Backend Sync Hook
 * Starts empty and loads only real opportunities/deals from the backend API and Supabase Broadcast.
 */
export const useRealTimeDeals = (creatorId = null) => {
  const [deals, setDeals] = useState([]);
  const [activeNotification, setActiveNotification] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const fetchLiveDeals = useCallback(async () => {
    try {
      const res = await fetch('/api/opportunities');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.opportunities)) {
        setDeals(data.opportunities);
      }
    } catch {
      // Keep current state when offline
    }
  }, []);

  useEffect(() => {
    fetchLiveDeals();
  }, [fetchLiveDeals]);

  // Real-time channel subscription (Supabase Broadcast Channel)
  useEffect(() => {
    if (!creatorId) return undefined;
    let channel;
    try {
      channel = supabase
        .channel(`creator:${creatorId}:deals`)
        .on('broadcast', { event: 'DEAL_MATCHED' }, (payload) => {
          if (payload?.newDeal) {
            setDeals((prev) => [payload.newDeal, ...prev.filter((d) => d.dealId !== payload.newDeal.dealId)]);
            setActiveNotification(payload.newDeal);
          }
        })
        .subscribe();
    } catch (err) {
      console.warn('Real-time Supabase deals channel unavailable:', err);
    }

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [creatorId]);

  const simulateIncomingDeal = useCallback(() => {
    fetchLiveDeals();
  }, [fetchLiveDeals]);

  const acceptDeal = useCallback((dealId) => {
    setDeals((prev) =>
      prev.map((deal) =>
        deal.dealId === dealId ? { ...deal, status: 'ACCEPTED' } : deal
      )
    );
    if (activeNotification?.dealId === dealId) {
      setActiveNotification(null);
    }
  }, [activeNotification]);

  const clearNotification = useCallback(() => {
    setActiveNotification(null);
  }, []);

  return {
    deals,
    activeNotification,
    clearNotification,
    simulateIncomingDeal,
    acceptDeal,
    isSimulating,
    setIsSimulating,
    refreshDeals: fetchLiveDeals,
  };
};

export default useRealTimeDeals;
