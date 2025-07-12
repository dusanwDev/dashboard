import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class OpenAiService {
  // TODO: Replace with your OpenAI API key (for demo/dev only!)
  private apiKey = 'sk-...';

  constructor(private http: HttpClient) {}

  getSentiment(prompt: string): Observable<any> {
    const body = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }]
    };
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.apiKey}`
    });
    return this.http.post('https://api.openai.com/v1/chat/completions', body, { headers });
  }
} 