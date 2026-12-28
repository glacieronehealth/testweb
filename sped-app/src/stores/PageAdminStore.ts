/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { makeAutoObservable, runInAction } from 'mobx';
import type { BrokenReference, PageAdminRepository, PageReference } from '../interfaces/PageAdmin.ts';
import { HttpPageAdminRepository } from '../adapters/HttpPageAdminRepository.ts';

// The list of pages and the page management actions (dev mode only; production never loads it).
export class PageAdminStore {
  pages: string[] = [];
  // False until the list was loaded once, so callers can tell "unknown" from "does not exist".
  loaded = false;
  loading = false;
  busy = false;
  error: string | null = null;

  private readonly repository: PageAdminRepository;

  constructor(repository: PageAdminRepository = new HttpPageAdminRepository()) {
    this.repository = repository;
    makeAutoObservable<PageAdminStore, 'repository'>(this, { repository: false });
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const pages = await this.repository.listPages();
      runInAction(() => {
        this.pages = pages;
        this.loaded = true;
        this.loading = false;
      });
    } catch (err) {
      runInAction(() => {
        this.error = messageOf(err, 'The pages could not be loaded');
        this.loading = false;
      });
    }
  }

  exists(pageId: string): boolean {
    return this.pages.includes(pageId);
  }

  // Null (see `error`) if the references could not be determined.
  async references(pageId: string): Promise<PageReference[] | null> {
    this.error = null;
    try {
      return await this.repository.findReferences(pageId);
    } catch (err) {
      runInAction(() => { this.error = messageOf(err, 'The references could not be determined'); });
      return null;
    }
  }

  // Null (see `error`) if the check failed.
  async checkLinks(): Promise<BrokenReference[] | null> {
    this.error = null;
    try {
      return await this.repository.checkLinks();
    } catch (err) {
      runInAction(() => { this.error = messageOf(err, 'The links could not be checked'); });
      return null;
    }
  }

  create(pageId: string): Promise<boolean> {
    return this.change(() => this.repository.createPage(pageId), 'The page could not be created');
  }

  rename(pageId: string, newPageId: string): Promise<boolean> {
    return this.change(() => this.repository.renamePage(pageId, newPageId), 'The page could not be renamed');
  }

  delete(pageId: string): Promise<boolean> {
    return this.change(() => this.repository.deletePage(pageId), 'The page could not be deleted');
  }

  // Runs a change, then refreshes the list; resolves to whether the change worked.
  private async change(run: () => Promise<void>, fallback: string): Promise<boolean> {
    this.busy = true;
    this.error = null;
    try {
      await run();
    } catch (err) {
      runInAction(() => {
        this.error = messageOf(err, fallback);
        this.busy = false;
      });
      return false;
    }
    await this.load();
    runInAction(() => { this.busy = false; });
    return true;
  }
}

function messageOf(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}
