import { useState, useCallback } from 'react';

export function useHistory<T>(initialState: T) {
  const [state, setInternalState] = useState<T>(initialState);
  const [history, setHistory] = useState<T[]>([initialState]);
  const [pointer, setPointer] = useState<number>(0);

  const setState = useCallback((action: T | ((prev: T) => T)) => {
    setInternalState((prev) => {
      const nextState = typeof action === 'function' ? (action as Function)(prev) : action;
      
      setHistory((prevHistory) => {
        const newHistory = prevHistory.slice(0, pointer + 1);
        newHistory.push(nextState);
        return newHistory;
      });
      setPointer((prevPointer) => prevPointer + 1);
      
      return nextState;
    });
  }, [pointer]);

  const undo = useCallback(() => {
    setPointer((prev) => {
      if (prev > 0) {
        const newPointer = prev - 1;
        setInternalState(history[newPointer]);
        return newPointer;
      }
      return prev;
    });
  }, [history]);

  const redo = useCallback(() => {
    setPointer((prev) => {
      if (prev < history.length - 1) {
        const newPointer = prev + 1;
        setInternalState(history[newPointer]);
        return newPointer;
      }
      return prev;
    });
  }, [history]);

  const resetHistory = useCallback((newState: T) => {
    setInternalState(newState);
    setHistory([newState]);
    setPointer(0);
  }, []);

  return [state, setState, undo, redo, resetHistory] as const;
}
