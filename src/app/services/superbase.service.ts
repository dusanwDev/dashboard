import { createClient } from '@supabase/supabase-js';
import { Injectable } from '@angular/core';
import { Subject, BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SuperbaseService {
  supabaseUrl = 'https://dxthjvqagazaofhasagl.supabase.co';
  supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR4dGhqdnFhZ2F6YW9maGFzYWdsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE4MjQ3MDYsImV4cCI6MjA2NzQwMDcwNn0.tKWGueG9jhPhY7IGH6TeyZ2i5b2_7qEeoNdqxfEhHqc';
  supabase = createClient(this.supabaseUrl, this.supabaseAnonKey);
  public userUpdated$ = new Subject<void>();
  public countdown$ = new BehaviorSubject<number>(60 * 60 * 1000); // 1 hour in ms
  private countdownInterval: any;

  startCountdown(durationMs: number) {
    this.clearCountdown();
    this.countdown$.next(durationMs);
    let remaining = durationMs;
    this.countdownInterval = setInterval(() => {
      remaining -= 1000;
      if (remaining <= 0) {
        this.countdown$.next(0);
        this.clearCountdown();
      } else {
        this.countdown$.next(remaining);
      }
    }, 1000);
  }

  clearCountdown() {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
  }
  constructor() { }
  signIn(email: string, password: string) {
    return this.supabase.auth.signInWithPassword({ email, password });
  }
  getUser() {
    return this.supabase.auth.getUser();
  }
  logout() {
    return this.supabase.auth.signOut();
  }

  async addFavorite(symbol: string, name: string, market: string, sector?: string, subIndustry?: string) {
    const user = await this.supabase.auth.getUser();
    if (!user.data.user) throw new Error('Not authenticated');
    const insertObj: any = {
      user_id: user.data.user.id,
      symbol,
      name,
      market
    };
    if (sector) insertObj.sector = sector;
    if (subIndustry) insertObj.subIndustry = subIndustry;
    const { data, error } = await this.supabase.from('favorites').insert([insertObj]);
    if (error) throw error;
    return data;
  }

  async getFavorites() {
    const user = await this.supabase.auth.getUser();
    if (!user.data.user) throw new Error('Not authenticated');
    const { data, error } = await this.supabase
      .from('favorites')
      .select('*')
      .eq('user_id', user.data.user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  }

  async removeFavorite(symbol: string, market: string) {
    const user = await this.supabase.auth.getUser();
    if (!user.data.user) throw new Error('Not authenticated');
    const { error } = await this.supabase
      .from('favorites')
      .delete()
      .eq('user_id', user.data.user.id)
      .eq('symbol', symbol)
      .eq('market', market);
    if (error) throw error;
    return true;
  }
}
