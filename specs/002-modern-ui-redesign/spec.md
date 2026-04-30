# Feature Specification: Modern UI with Domain-Grouped Tabs

**Feature Branch**: `002-modern-ui-redesign`  
**Created**: 2026-05-01  
**Status**: Draft  
**Input**: "Create a modern UI with better user experience and app usability. Show option to group tabs based on domain like stacked tabs UI."

## Overview

Redesign the Tab Manager's main content area to provide a modern, intuitive tab browsing experience. The key innovation is **domain-based tab grouping** — tabs from the same domain (e.g., github.com, stackoverflow.com) are visually stacked together, reducing visual clutter and making it easy to scan and manage large numbers of saved tabs.

## User Scenarios & Testing

### User Story 1 - View Tabs Grouped by Domain (Priority: P1)

A user activates a workspace with 20+ tabs across various sites. Instead of a flat grid, they see tabs grouped by domain (e.g., 5 GitHub tabs stacked together, 3 Stack Overflow tabs together). Each group shows the domain name, favicon, and tab count, with the ability to expand/collapse.

**Why this priority**: This is the core differentiating UX improvement — makes large tab collections manageable.

**Acceptance Scenarios**:

1. **Given** a workspace has tabs from multiple domains, **When** the user views the workspace, **Then** tabs are grouped by domain with a header showing domain name, favicon, and count.
2. **Given** a domain group has 3+ tabs, **When** displayed, **Then** the group shows a compact "stacked" visual with overlapping tab previews.
3. **Given** a domain group is collapsed, **When** the user clicks it, **Then** it expands to show all individual tabs in that group.
4. **Given** a single tab exists for a domain, **When** displayed, **Then** it appears as a standalone card (no stacking).

---

### User Story 2 - Toggle Between Grouped and Flat View (Priority: P2)

A user prefers to see all tabs in a flat grid without grouping. They can toggle between "Grouped" and "All" view modes via a simple control in the header.

**Acceptance Scenarios**:

1. **Given** the user is in grouped view, **When** they click the "All" view toggle, **Then** all tabs display in a flat grid (current behavior).
2. **Given** the user switches view mode, **When** they reload, **Then** the preference is persisted.

---

### User Story 3 - Modern Visual Design (Priority: P1)

The overall UI is refreshed with improved spacing, subtle animations, better typography hierarchy, and a cleaner visual language. Cards have better hover states, the layout is more spacious, and interactions feel smooth.

**Acceptance Scenarios**:

1. **Given** the user views a tab card, **When** they hover, **Then** a smooth scale/shadow animation plays.
2. **Given** the workspace is active, **Then** the domain group headers use the domain's favicon prominently with clear typography.
3. **Given** domain groups exist, **Then** transition animations play when expanding/collapsing groups.

---

### User Story 4 - Quick Actions on Domain Groups (Priority: P2)

A user can perform bulk actions on a domain group: open all tabs in the group, remove the entire group, or drag-reorder groups.

**Acceptance Scenarios**:

1. **Given** a domain group header is hovered, **When** the user clicks "Open All", **Then** all tabs in that domain open in the browser.
2. **Given** a domain group header is hovered, **When** the user clicks the remove icon, **Then** all tabs in that group are removed from the workspace (with confirmation).

---

## Technical Requirements

- **Component**: New `DomainGroup.svelte` component for stacked domain display
- **Component**: Refactored `TabList.svelte` with view mode toggle (grouped/flat)
- **Data**: Group tabs by extracting hostname from URL
- **State**: Persist view mode preference in settings
- **Animation**: Svelte transitions for expand/collapse and hover effects
- **Responsive**: Works well from 3-column layout to collapsed single-column

## Non-Goals

- No changes to the workspace switching logic (already implemented in 001)
- No changes to the service worker or sync engine
- No changes to data models (tabs structure remains the same)
- No search/filter functionality (future feature)
