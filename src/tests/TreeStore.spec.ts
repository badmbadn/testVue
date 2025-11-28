import { describe, it, expect, beforeEach } from 'vitest'
import TreeStore from '@/lib/TreeStore'
import type { TreeNodeBase } from '@/lib/types'

const items: TreeNodeBase[] = [
  { id: 1, parent: null, label: 'Айтем 1' },
  { id: '91064cee', parent: 1, label: 'Айтем 2' },
  { id: 3, parent: 1, label: 'Айтем 3' },
  { id: 4, parent: '91064cee', label: 'Айтем 4' },
  { id: 5, parent: '91064cee', label: 'Айтем 5' },
  { id: 6, parent: '91064cee', label: 'Айтем 6' },
  { id: 7, parent: 4, label: 'Айтем 7' },
  { id: 8, parent: 4, label: 'Айтем 8' }
]

let store: TreeStore<TreeNodeBase>

beforeEach(() => {
  store = new TreeStore(items)
})

describe('TreeStore', () => {
  it('getAll returns copy of items', () => {
    const all = store.getAll()
    expect(all).toHaveLength(items.length)
    expect(all).not.toBe(items)
  })

  it('getItem / getChildren', () => {
    expect(store.getItem(1)?.label).toBe('Айтем 1')
    const ch = store.getChildren('91064cee').map((x) => x.id)
    expect(ch.sort()).toEqual([4, 5, 6].sort())
  })

  it('getAllChildren', () => {
    const all = store.getAllChildren('91064cee').map((x) => x.id)
    expect(all.sort()).toEqual([4, 5, 6, 7, 8].sort())
  })

  it('getAllParents returns path from node up to root including self', () => {
    const pathIds = store.getAllParents(8).map((x) => x.id)
    expect(pathIds).toEqual([8, 4, '91064cee', 1])
  })

  it('addItem and removeItem', () => {
    store.addItem({ id: 100, parent: 3, label: 'Новый' })
    expect(store.getChildren(3).map((x) => x.id)).toContain(100)

    store.removeItem('91064cee')
    const idsLeft = store.getAll().map((x) => x.id)
    for (const del of ['91064cee', 4, 5, 6, 7, 8]) {
      expect(idsLeft).not.toContain(del)
    }
  })

  it('updateItem (reparent) with cycle guard', () => {
    store.updateItem({ id: 3, parent: 4 })
    expect(store.getChildren(4).map((x) => x.id)).toContain(3)

    expect(() => store.updateItem({ id: 1, parent: 8 })).toThrow()
  })
})