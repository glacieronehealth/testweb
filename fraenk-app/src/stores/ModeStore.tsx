import { makeAutoObservable, runInAction } from 'mobx';

export class ModeStore {
  mode: string = "production";

  constructor() {
    makeAutoObservable(this);
  }

  async loadJson(url: string) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as string;
      runInAction(() => {
        this.mode = data;
      });
    } catch (err) {
    }
  }

  isProduction() {
    return this.mode === "production";
  }
}
