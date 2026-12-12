import { Injectable } from '@angular/core';
import { Item } from '../models/item';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../config/api.config';

@Injectable({
  providedIn: 'root'
})
export class ItemService {

  constructor(private http: HttpClient) {}

    listarApi(): Observable<Item[]> {
      return this.http.get<Item[]>(`${API_URL}/itens`);
    }

    buscarPorIdApi(id: number): Observable<Item> {
      return this.http.get<Item>(`${API_URL}/itens/${id}`);
    }

}