export class EditCommand {
    readonly before: string
    readonly after: string
    readonly maskTargets?: number[]
    constructor(before: string, after: string, maskTargets?: number[]) {
        this.before = before
        this.after = after
        this.maskTargets = maskTargets
    }
    undo() { return this.before }
    redo() { return this.after }
}

export class History {
    private past: EditCommand[] = []
    private future: EditCommand[] = []
    current = ''
    get canUndo() { return !!this.past.length }
    get canRedo() { return !!this.future.length }

    reset(value: string) {
        this.current = value
        this.past = []
        this.future = []
    }

    commit(value: string, maskTargets?: number[]) {
        if (this.current === value) return false
        this.past.push(new EditCommand(this.current, value, maskTargets))
        this.current = value
        this.future = []
        let size = 0
        for (let i = this.past.length - 1; i >= 0; i--) {
            size += this.past[i].before.length
            if (this.past.length - i > 50 || (size > 24_000_000 && i < this.past.length - 1)) {
                this.past.splice(0, i + 1)
                break
            }
        }
        return true
    }

    maskTargets(redo: boolean) {
        const stack = redo ? this.future : this.past
        return stack[stack.length - 1]?.maskTargets
    }

    step(redo = false) {
        const command = (redo ? this.future : this.past).pop()
        if (!command) return
        if (redo) this.past.push(command)
        else this.future.push(command)
        this.current = redo ? command.redo() : command.undo()
        return this.current
    }
}
