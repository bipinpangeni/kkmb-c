import React, { createContext, useContext, useState, useEffect } from 'react';

interface CurrencyContextType {
  currencyCode: string;
  exchangeRate: number;
  formatPrice: (priceInUSD: number) => string;
  isLoading: boolean;
}

const CurrencyContext = createContext<CurrencyContextType>({
  currencyCode: 'USD',
  exchangeRate: 1,
  formatPrice: (price) => `$${price.toLocaleString()}`,
  isLoading: false,
});

export const CurrencyProvider = ({ children }: { children: React.ReactNode }) => {
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [exchangeRate, setExchangeRate] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    
    const fetchCurrencyData = async () => {
      try {
        setIsLoading(true);
        // 1. Detect user's local currency based on IP
        let localCurrency = 'USD';
        try {
          const ipRes = await fetch('https://ipapi.co/json/');
          if (ipRes.ok) {
            const ipData = await ipRes.json();
            if (ipData && ipData.currency) {
              localCurrency = ipData.currency;
            }
          }
        } catch (ipErr) {
          // Silently fall back to USD if IP detection fails (rate limits, adblockers, etc.)
        }

        // 2. Fetch live exchange rates relative to USD
        if (localCurrency !== 'USD') {
          try {
            const rateRes = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
            if (rateRes.ok) {
              const rateData = await rateRes.json();
              if (mounted && rateData && rateData.rates && rateData.rates[localCurrency]) {
                setCurrencyCode(localCurrency);
                setExchangeRate(rateData.rates[localCurrency]);
              }
            }
          } catch (rateErr) {
            // Silently fall back to USD if rate fetch fails
          }
        }
      } catch (error) {
        // Safe catch-all, intentionally silent to avoid console spam when defaulting to USD
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    fetchCurrencyData();

    return () => {
      mounted = false;
    };
  }, []);

  const formatPrice = (priceInUSD: number) => {
    const converted = priceInUSD * exchangeRate;
    
    return new Intl.NumberFormat(navigator.language || 'en-US', {
      style: 'currency',
      currency: currencyCode,
      maximumFractionDigits: 0,
    }).format(converted);
  };

  return (
    <CurrencyContext.Provider value={{ currencyCode, exchangeRate, formatPrice, isLoading }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);
