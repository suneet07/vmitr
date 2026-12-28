'use client';

import { createContext } from 'react';

/* True for a chapter adviser: every form of the chapter shows its contents, and none can be sent */
export const ViewOnly = createContext(false);

export const LookOnly = ({ children }) => <ViewOnly value={true}>{children}</ViewOnly>;
