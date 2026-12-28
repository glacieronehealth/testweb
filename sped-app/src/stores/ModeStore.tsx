/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { makeAutoObservable, runInAction } from 'mobx';

export class ModeStore {
  mode = "production";

  constructor() {
    makeAutoObservable(this);
  }

  async loadJson(url: string) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
      const data = (await res.json()) as string;
      runInAction(() => {
        this.mode = data;
      });
    } catch (err) {
      console.error('Could not load the app mode; staying in production mode.', err);
    }
  }

  isProduction() {
    return this.mode === "production";
  }
}
