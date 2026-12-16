import { History } from './history'
import type { Board } from './model'

export type TabInfo = { id: string; name: string; dirty: boolean }
export type Session = { active: string; tabs: (TabInfo & { project: string })[] }
export type View = { zoom: number; centerX: number; centerY: number }

export class DocumentTab {
    readonly history = new History()
    readonly id: string
    name: string
    private saved: string | null
    view?: View
    selection: number[] = []
    activeLayer = ''

    constructor(name: string, project: string, id = crypto.randomUUID().replace(/-/g, ''), dirty = false) {
        this.id = id
        this.name = name
        this.history.reset(project)
        this.saved = dirty ? null : project
    }

    markSaved() { this.saved = this.history.current }

    info(project = this.history.current): TabInfo {
        return { id: this.id, name: this.name, dirty: this.saved !== project }
    }
}

export class Documents {
    private tabs: DocumentTab[] = []
    current!: DocumentTab

    get list() { return this.tabs.map(tab => tab.info()) }
    find(id: string) { return this.tabs.find(tab => tab.id === id) }

    add(board: Board, project: string) {
        const tab = new DocumentTab(board.name, project)
        this.tabs.push(tab)
        return tab
    }

    restore(session: Session) {
        this.tabs = session.tabs.map(t => new DocumentTab(t.name, t.project, t.id, t.dirty))
        this.current = this.find(session.active) ?? this.tabs[0]
    }

    snapshot(draft?: string): Session {
        return {
            active: this.current.id,
            tabs: this.tabs.map(tab => {
                const project = tab === this.current && draft !== undefined ? draft : tab.history.current
                return { ...tab.info(project), project }
            }),
        }
    }

    neighbor(tab: DocumentTab) {
        const i = this.tabs.indexOf(tab)
        return this.tabs[i + 1] ?? this.tabs[i - 1]
    }

    remove(tab: DocumentTab) {
        this.tabs = this.tabs.filter(other => other !== tab)
    }
}
