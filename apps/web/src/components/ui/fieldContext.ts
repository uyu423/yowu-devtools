import { createContext, useContext } from 'react';

/** Attributes that connect a control with the `Field` around it */
export interface FieldControl {
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}

export const FieldContext = createContext<{
  control: FieldControl;
  labelId?: string;
}>({ control: {} });

export const useField = () => useContext(FieldContext);
