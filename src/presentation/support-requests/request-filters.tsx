import { RotateCcw, Search } from 'lucide-react'
import { Select } from '../shared/select'
import { Tooltip } from '../shared/tooltip'
import { FormField } from './request-form'
import { priorityFilterOptions, sortOptions, statusFilterOptions } from './request-options'
import { defaultFilters } from './use-request-filters'
import type { RequestFilters as Filters } from './use-request-filters'

export function RequestFilters({ filters, onChange }: {
  filters: Filters
  onChange: (filters: Filters) => void
}) {
  const active = Boolean(filters.search || filters.status || filters.priority || filters.sort !== defaultFilters.sort)

  return (
    <div className="filter-grid" aria-label="Filtros de solicitudes" role="group">
      <label className="field search-field">
        <span>Buscar</span>
        <span className="search-control">
          <Search size={17} aria-hidden="true" />
          <input type="search" value={filters.search} maxLength={120} placeholder="Título, descripción o cliente"
            onChange={(event) => onChange({ ...filters, search: event.target.value })} />
        </span>
      </label>
      <FormField id="filter-status" label="Estado">
        <Select id="filter-status" value={filters.status} options={statusFilterOptions}
          onValueChange={(status) => onChange({ ...filters, status })} />
      </FormField>
      <FormField id="filter-priority" label="Prioridad">
        <Select id="filter-priority" value={filters.priority} options={priorityFilterOptions}
          onValueChange={(priority) => onChange({ ...filters, priority })} />
      </FormField>
      <FormField id="filter-sort" label="Ordenar por">
        <Select id="filter-sort" value={filters.sort} options={sortOptions}
          onValueChange={(sort) => onChange({ ...filters, sort })} />
      </FormField>
      <Tooltip label="Restablecer filtros">
        <button type="button" className="icon-button filter-reset" aria-label="Restablecer filtros"
          disabled={!active} onClick={() => onChange(defaultFilters)}>
          <RotateCcw size={17} aria-hidden="true" />
        </button>
      </Tooltip>
    </div>
  )
}
