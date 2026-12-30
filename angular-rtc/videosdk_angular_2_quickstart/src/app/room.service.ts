import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";
import { environment } from "../enviroments/enviroment";

@Injectable({ providedIn: "root" })
export class RoomService {
  constructor(private http: HttpClient) {}

  private headers(): HttpHeaders {
    return new HttpHeaders({
      authorization: environment.token,
      "Content-Type": "application/json",
    });
  }

  createRoom(): Observable<string> {
    return this.http
      .post<{ roomId: string }>("https://api.videosdk.live/v2/rooms", {}, { headers: this.headers() })
      .pipe(map((response) => response.roomId));
  }

  validateRoom(roomId: string): Observable<boolean> {
    return this.http
      .get<{ roomId: string }>(`https://api.videosdk.live/v2/rooms/validate/${roomId}`, { headers: this.headers() })
      .pipe(map((response) => response.roomId === roomId));
  }
}
