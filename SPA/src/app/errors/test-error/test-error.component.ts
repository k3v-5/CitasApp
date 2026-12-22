import { HttpClient } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-test-error',
  templateUrl: './test-error.component.html',
  styleUrls: ['./test-error.component.css']
})
export class TestErrorComponent implements OnInit{
  baseUrl = environment.apiUrl;
  ValidationErrors: string [] = [];
error: any;

  constructor(private http: HttpClient){ }
  ngOnInit(): void {
    
  }

  get400ValidationError():void{
    this.http.post(this.baseUrl + "account/register", {}).subscribe({
      next: response => console.log(response),
      error: error=> {
        console.log(error);
        this.ValidationErrors = Array.isArray(error) ? error : [];
      }
    })
  }
  get400Error():void{
    this.http.get(this.baseUrl + "buggy/bad-request").subscribe({
      next: response => console.log(response),
      error: error=> console.log(error)
    })
  }

  get401Error():void{
    this.http.get(this.baseUrl + "buggy/auth").subscribe({
      next: response => console.log(response),
      error: error=> console.log(error)
    })
  }

  get404Error():void{
    this.http.get(this.baseUrl + "buggy/not-found").subscribe({
      next: response => console.log(response),
      error: error=> console.log(error)
    })
  }

  get500Error():void{
    this.http.get(this.baseUrl + "buggy/server-error").subscribe({
      next: response => console.log(response),
      error: error=> console.log(error)
    })
  }

}
