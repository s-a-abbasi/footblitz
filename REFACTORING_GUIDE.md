# Refactoring Guide

This document outlines the refactoring plan for the Portfolio HQ application.

## ✅ Completed

1. **CSV Parser** - Extracted to `src/utils/csvParser.ts` with robust quote handling
2. **Constants** - Extracted to `src/lib/constants.ts` (COLORS, STATUS_CONFIG, etc.)
3. **Types** - Updated `src/types/index.ts` with all necessary interfaces

## 🚧 In Progress / Next Steps

### Priority 1: Extract UI Components

Create `src/components/ui/`:
- `Card.tsx` - Reusable card component
- `Btn.tsx` - Button component with variants
- `Input.tsx` - Input field component
- `Modal.tsx` - Modal dialog component
- `Pill.tsx` - Pill/badge component
- `IconBtn.tsx` - Icon button component
- `MobileDrawer.tsx` - Mobile drawer component

### Priority 2: Extract Chart Components

Create `src/components/charts/`:
- `RiskReturnChart.tsx` - Scatter plot with memoization
- `MoversPanel.tsx` - Sidebar panel with memoization
- `AllocationChart.tsx` - Pie/Treemap chart
- `PerformanceChart.tsx` - Bar chart

**Critical Fixes for Charts:**
- Wrap components in `React.memo()`
- Move `generateInsight` to `useCallback` with proper dependencies
- Fix key props (remove `idx` from keys)
- Add abort controller for API calls

### Priority 3: Extract Custom Hooks

Create `src/hooks/`:
- `useFinnhub.ts` - API calls with abort controller and caching
- `usePortfolioCalculations.ts` - Portfolio calculations logic
- `useMarketData.ts` - Market data fetching and state

**Critical Fixes:**
- Add `isMounted` flag to prevent state updates on unmounted components
- Implement request cancellation with AbortController
- Add caching to prevent redundant API calls
- Batch API requests where possible

### Priority 4: Extract Business Logic

Create `src/lib/`:
- `portfolioCalculations.ts` - All calculation logic
- `portfolioHelpers.ts` - Portfolio CRUD operations

## Critical Bug Fixes

### 1. CSV Parser ✅
- **Fixed**: Now handles quoted commas correctly
- **Location**: `src/utils/csvParser.ts`

### 2. API Rate Limiting
- **Issue**: Sequential API calls cause 30+ second loading
- **Fix**: Implement batching and caching in `useFinnhub.ts`

### 3. Component Memoization
- **Issue**: Charts re-render on every quote update
- **Fix**: Wrap in `React.memo()` and use `useCallback` for handlers

### 4. Mobile Viewport
- **Issue**: `100vh` cuts off content on mobile
- **Fix**: Use `h-screen supports-[height:100dvh]:h-[100dvh]`

### 5. Key Props
- **Issue**: Using `idx` in keys causes animation glitches
- **Fix**: Use unique identifiers like `${pid}-${ticker}`

## File Structure

```
src/
├── components/
│   ├── ui/
│   │   ├── Card.tsx
│   │   ├── Btn.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Pill.tsx
│   │   ├── IconBtn.tsx
│   │   └── MobileDrawer.tsx
│   ├── charts/
│   │   ├── RiskReturnChart.tsx
│   │   ├── MoversPanel.tsx
│   │   ├── AllocationChart.tsx
│   │   └── PerformanceChart.tsx
│   └── portfolio/
│       ├── PortfolioHeader.tsx
│       ├── HoldingsTable.tsx
│       └── KPIGrid.tsx
├── hooks/
│   ├── useLocal.ts (existing)
│   ├── useFinnhub.ts
│   ├── usePortfolioCalculations.ts
│   └── useMarketData.ts
├── lib/
│   ├── constants.ts (✅ done)
│   ├── portfolioCalculations.ts
│   └── portfolioHelpers.ts
├── types/
│   └── index.ts (✅ updated)
├── utils/
│   ├── formatters.ts (existing)
│   ├── helpers.ts (existing)
│   └── csvParser.ts (✅ done)
└── App.tsx (simplified main component)
```

## Migration Steps

1. **Update imports in App.tsx:**
   ```typescript
   import { parseCSV } from "./utils/csvParser";
   import { COLORS, STATUS_CONFIG, REFRESH_INTERVAL } from "./lib/constants";
   import type { Holding, Row, Status } from "./types";
   ```

2. **Extract components one at a time:**
   - Start with UI components (low risk)
   - Then chart components (medium risk)
   - Finally hooks and business logic (higher risk)

3. **Test after each extraction:**
   - Verify functionality
   - Check for TypeScript errors
   - Test edge cases

## Performance Optimizations

1. **Memoization:**
   - Wrap chart components in `React.memo()`
   - Use `useMemo` for expensive calculations
   - Use `useCallback` for event handlers

2. **API Optimization:**
   - Batch requests where possible
   - Cache responses
   - Use AbortController for cancellation

3. **Rendering:**
   - Virtualize long lists if needed
   - Lazy load heavy components
   - Optimize re-render triggers

## Testing Checklist

- [ ] CSV import with quoted commas
- [ ] CSV import with Account Summary cash
- [ ] Portfolio calculations
- [ ] Chart rendering and interactions
- [ ] API rate limiting and caching
- [ ] Mobile viewport height
- [ ] Component memoization
- [ ] Keyboard navigation
- [ ] Error handling
