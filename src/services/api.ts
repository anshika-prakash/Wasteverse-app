import { httpApi } from './httpApi';
import { mockApi } from './mockApi';
import type { WasteVerseAPI } from '../types/contracts';

const useMock = import.meta.env.VITE_USE_MOCK !== 'false';
export const api: WasteVerseAPI = useMock ? mockApi : httpApi;