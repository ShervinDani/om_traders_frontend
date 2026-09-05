import { useEffect, useRef, useState } from 'react';
import { getErrorMessage } from './api/client';

export function useLoad(loader, fallback = []) {
  const [state, setState] = useState({ data: fallback, loading: true, error: '' });
  const loaderRef = useRef(loader);
  const fallbackRef = useRef(fallback);
  useEffect(() => { let active = true; loaderRef.current().then((result) => active && setState({ data: result?.data || result || fallbackRef.current, loading: false, error: '' })).catch((error) => active && setState({ data: fallbackRef.current, loading: false, error: getErrorMessage(error) })); return () => { active = false; }; }, []);
  return state;
}
