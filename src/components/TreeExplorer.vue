<template>
  <section class="tree-explorer-shell">
    <ag-grid-vue
      class="ag-theme-alpine"
      style="width: 100%"

      :rowData="rowData"
      :columnDefs="columnDefs"
      :defaultColDef="defaultColDef"

      :treeData="true"
      :getDataPath="getDataPath"
      :getRowId="getRowId"
      :autoGroupColumnDef="autoGroupColumnDef"
      :groupDefaultExpanded="-1"
      :deltaRowDataMode="true"
      :suppressAnimationFrame="true"
      :suppressColumnMoveAnimation="true"
      :animateRows="true"
      :rowSelection="{ mode: 'singleRow' }"
      :theme="'legacy'"
      :domLayout="'autoHeight'"
    />
  </section>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import { AgGridVue } from 'ag-grid-vue3'

import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-alpine.css'

import {
  ModuleRegistry,
  AllCommunityModule,
  type ColDef,
  type ValueGetterParams,
  type IRowNode
} from 'ag-grid-community'
import { RowGroupingModule, TreeDataModule } from 'ag-grid-enterprise'
ModuleRegistry.registerModules([AllCommunityModule, RowGroupingModule, TreeDataModule])

import TreeStore from '../lib/TreeStore'
import type { Id, TreeNodeBase } from '../lib/types'

type ExplorerRow = TreeNodeBase & {
  path: string[]
  category: 'Группа' | 'Элемент'
}


const baseTree: TreeNodeBase[] = [
  { id: 1, parent: null, label: 'Айтем 1' },
  { id: '91064cee', parent: 1, label: 'Айтем 2' },
  { id: 3, parent: 1, label: 'Айтем 3' },
  { id: 4, parent: '91064cee', label: 'Айтем 4' },
  { id: 5, parent: '91064cee', label: 'Айтем 5' },
  { id: 6, parent: '91064cee', label: 'Айтем 6' },
  { id: 7, parent: 4, label: 'Айтем 7' },
  { id: 8, parent: 4, label: 'Айтем 8' }
]

function buildLargeDataset(multiplier: number): TreeNodeBase[] {
  const items: TreeNodeBase[] = []
  const blockSize = 100

  for (let copy = 0; copy < multiplier; copy += 1) {
    const suffix = copy === 0 ? '' : `-${copy}`
    const offset = copy * blockSize
    const transformId = (value: Id | null): Id | null => {
      if (value === null) return null
      if (typeof value === 'number') return value + offset
      return copy === 0 ? value : `${value}${suffix}`
    }

    baseTree.forEach((node) => {
      items.push({
        ...node,
        id: transformId(node.id)!,
        parent: transformId(node.parent),
        label: copy === 0 ? node.label : `${node.label} #${copy + 1}`
      })
    })
  }

  return items
}

const initialItems = buildLargeDataset(3)

const store = new TreeStore<TreeNodeBase>(initialItems)
const rowData = ref<ExplorerRow[]>([])

const columnDefs = ref<ColDef<ExplorerRow>[]>([
  {
    headerName: '№ п/п',
    width: 90,
    pinned: 'left',
    valueGetter: (p: ValueGetterParams<ExplorerRow>) => {
      const node = p.node as IRowNode<ExplorerRow> | null
      return node?.rowIndex != null ? String(node.rowIndex + 1) : ''
    }
  },
  {
    headerName: 'Категория',
    width: 140,
    field: 'category'
  },
  {
    headerName: 'ID',
    width: 160,
    field: 'id',
    valueGetter: (p: ValueGetterParams) => (p.data ? String(p.data.id) : '')
  }
])

const defaultColDef: ColDef<ExplorerRow> = { resizable: true, sortable: true, filter: true, flex: 1 }

const autoGroupColumnDef: ColDef<ExplorerRow> = {
  headerName: 'Название',
  minWidth: 300,
  cellRendererParams: {
    suppressCount: true
  }
}

const getRowId = (params: { data: ExplorerRow }) => String(params.data.id)

const getDataPath = (data: ExplorerRow) => data.path

function rebuild() {
  const all = store.getAll()
  rowData.value = all.map((item): ExplorerRow => {
    const parents = store.getAllParents(item.id).slice().reverse()
    const path: string[] = parents
      .filter((n) => n.id !== item.id)
      .map((n) => String(n.label ?? n.id))

    path.push(String(item.label ?? item.id))

    const hasChildren = store.getChildren(item.id).length > 0

    return {
      ...item,
      path,
      category: hasChildren ? 'Группа' : 'Элемент'
    }
  })
}

rebuild()
</script>

<style>
.tree-explorer-shell {
  width: 100%;
}

.tree-explorer-shell .ag-row-animation {
  transition: transform 100ms linear, opacity 120ms linear;
  will-change: transform, opacity;
}

.tree-explorer-shell .ag-row-position-absolute.ag-row-animation {
  opacity: 0.65;
}

.tree-explorer-shell .ag-row.ag-row-animation:not(.ag-row-position-absolute) {
  opacity: 1;
}
</style>
