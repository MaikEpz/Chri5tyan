import { useMemo, useReducer } from "react";
import { productionQuoteReducer, quoteAction } from "../../../application/production/productionQuoteReducer.js";
import {
  calculateProductionQuote,
  createProductionQuote,
  getMinimumProductionHours,
  getProductionHoursBreakdown,
  hasProductionAssistant,
} from "../../../domain/production/productionQuote.js";
import { getProductionType } from "../../../domain/production/productionTypes.js";

export function useProductionQuote(type) {
  const [quote, dispatch] = useReducer(
    productionQuoteReducer,
    type,
    createProductionQuote,
  );
  const production = useMemo(() => getProductionType(quote.type), [quote.type]);
  const pricing = useMemo(() => calculateProductionQuote(quote), [quote]);

  return {
    quote,
    production,
    pricing,
    minimumHours: getMinimumProductionHours(quote),
    hoursBreakdown: getProductionHoursBreakdown(quote),
    hasAssistant: hasProductionAssistant(quote),
    setQuantity: (field, value) => dispatch(quoteAction.setQuantity(field, value)),
    setOption: (field, value) => dispatch(quoteAction.setOption(field, value)),
    toggleExtra: (extra) => dispatch(quoteAction.toggleExtra(extra)),
    setCastingSelections: (selections) => dispatch(quoteAction.setCastingSelections(selections)),
    setLocationSelection: (selection) => dispatch(quoteAction.setLocationSelection(selection)),
  };
}
