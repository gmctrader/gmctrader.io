#property strict
#property version   "1.110"
#property description "Sync MT5 deal history and account snapshots to Ghost Discipline"

input string PairingCode = ""; // One-time code from Ghost Discipline > MT5 Auto Sync
const string SyncEndpoint = "https://euvfoyxntkqxoydgpqjq.supabase.co/functions/v1/mt5-sync";
input int SyncIntervalSeconds = 60;
input int DealsPerRequest = 100;

string deviceToken = "";
string tokenFile = "GhostDisciplineMT5_";
long lastTicket = 0;
bool syncBusy = false;
int lastStatus = 0;

string JsonEscape(string value) {
   StringReplace(value, "\\", "\\\\"); StringReplace(value, "\"", "\\\"");
   StringReplace(value, "\r", " "); StringReplace(value, "\n", " "); StringReplace(value, "\t", " ");
   return value;
}

string DealTypeName(long type) {
   switch((ENUM_DEAL_TYPE)type) {
      case DEAL_TYPE_BUY: return "BUY"; case DEAL_TYPE_SELL: return "SELL";
      case DEAL_TYPE_BALANCE: return "BALANCE"; case DEAL_TYPE_CREDIT: return "CREDIT";
      case DEAL_TYPE_CHARGE: return "CHARGE"; case DEAL_TYPE_CORRECTION: return "CORRECTION";
      case DEAL_TYPE_BONUS: return "BONUS"; case DEAL_TYPE_COMMISSION: return "COMMISSION";
      case DEAL_TYPE_INTEREST: return "INTEREST"; case DEAL_DIVIDEND: return "DIVIDEND";
      case DEAL_DIVIDEND_FRANKED: return "DIVIDEND_FRANKED"; case DEAL_TAX: return "TAX";
      default: return "OTHER";
   }
}

string DealEntryName(long entry) {
   if(entry==DEAL_ENTRY_IN) return "IN"; if(entry==DEAL_ENTRY_OUT) return "OUT";
   if(entry==DEAL_ENTRY_INOUT) return "INOUT"; if(entry==DEAL_ENTRY_OUT_BY) return "OUT_BY";
   return "OTHER";
}

string Post(string action, string payload, string bearer) {
   char data[], result[]; string resultHeaders;
   StringToCharArray(payload, data, 0, WHOLE_ARRAY, CP_UTF8);
   if(ArraySize(data)>0) ArrayResize(data, ArraySize(data)-1);
   string headers="Content-Type: application/json\r\napikey: " + "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV1dmZveXhudGtxeG95ZGdwcWpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUxNzg3MjQsImV4cCI6MjEwMDc1NDcyNH0.7P9bpz4i4ekENWBsnsI-Bs-pPqL8r2E1S-GkeXI5v-8\r\n";
   if(bearer!="") headers += "Authorization: Bearer " + bearer + "\r\n";
   int status=WebRequest("POST", SyncEndpoint, headers, 10000, data, result, resultHeaders);
   lastStatus=status;
   if(status<200 || status>=300) {
      if(status==-1) Print("Ghost Discipline sync could not connect (MT5 error ",GetLastError(),"). Check that ",SyncEndpoint," is allowed under Tools > Options > Expert Advisors.");
      else Print("Ghost Discipline sync HTTP ",status,": ",CharArrayToString(result,0,WHOLE_ARRAY,CP_UTF8));
      return ""; }
   return CharArrayToString(result,0,WHOLE_ARRAY,CP_UTF8);
}

string JsonString(string json, string key) {
   string needle="\""+key+"\":\""; int at=StringFind(json,needle); if(at<0) return "";
   at+=StringLen(needle); int end=StringFind(json,"\"",at); if(end<0) return "";
   return StringSubstr(json,at,end-at);
}

bool PairAccount() {
   if(StringLen(PairingCode)!=12) { Print("Open Ghost Discipline > MT5 Auto Sync and paste a fresh pairing code into the EA input."); return false; }
   string payload="{\"action\":\"pair\",\"code\":\""+PairingCode+"\",\"login\":\""+(string)AccountInfoInteger(ACCOUNT_LOGIN)+"\",\"server\":\""+JsonEscape(AccountInfoString(ACCOUNT_SERVER))+"\",\"currency\":\""+JsonEscape(AccountInfoString(ACCOUNT_CURRENCY))+"\",\"mode\":\""+(string)AccountInfoInteger(ACCOUNT_TRADE_MODE)+"\",\"label\":\"MetaTrader 5\"}";
   string response=Post("pair",payload,""); deviceToken=JsonString(response,"token");
   if(deviceToken=="") return false;
   int file=FileOpen(tokenFile+(string)AccountInfoInteger(ACCOUNT_LOGIN)+".txt",FILE_WRITE|FILE_TXT|FILE_ANSI);
   if(file!=INVALID_HANDLE) { FileWriteString(file,deviceToken+"\r\n"+PairingCode+"\r\n"); FileClose(file); }
   lastTicket=0;
   Print("Ghost Discipline: MT5 account paired. You can now sync account history."); return true;
}

// Broker server time minus UTC, rounded to the nearest 15 minutes.
long ServerOffset() {
   return (long)MathRound((double)(TimeTradeServer()-TimeGMT())/900.0)*900;
}

// How much a deal moved the account balance. Credit is held separately by MT5.
double BalanceEffect(ulong ticket) {
   if(HistoryDealGetInteger(ticket,DEAL_TYPE)==DEAL_TYPE_CREDIT) return 0;
   return HistoryDealGetDouble(ticket,DEAL_PROFIT)+HistoryDealGetDouble(ticket,DEAL_COMMISSION)+HistoryDealGetDouble(ticket,DEAL_SWAP)+HistoryDealGetDouble(ticket,DEAL_FEE);
}

// A rejected token is useless: forget it so a new pairing code can be used.
void ForgetRejectedToken() {
   if(lastStatus!=401) return;
   FileDelete(tokenFile+(string)AccountInfoInteger(ACCOUNT_LOGIN)+".txt");
   deviceToken=""; lastTicket=0;
   Print("Ghost Discipline: this connection was revoked. Generate a new pairing code and paste it into the EA inputs.");
}

string DealJson(ulong ticket, double balanceAfter) {
   long typ=HistoryDealGetInteger(ticket,DEAL_TYPE), ent=HistoryDealGetInteger(ticket,DEAL_ENTRY);
   string sym=HistoryDealGetString(ticket,DEAL_SYMBOL), comment=HistoryDealGetString(ticket,DEAL_COMMENT);
   return "{\"ticket\":"+(string)ticket+",\"position_id\":"+(string)HistoryDealGetInteger(ticket,DEAL_POSITION_ID)+",\"time\":"+(string)(HistoryDealGetInteger(ticket,DEAL_TIME)-ServerOffset())+",\"type\":\""+DealTypeName(typ)+"\",\"entry\":\""+DealEntryName(ent)+"\",\"symbol\":\""+JsonEscape(sym)+"\",\"volume\":"+DoubleToString(HistoryDealGetDouble(ticket,DEAL_VOLUME),2)+",\"price\":"+DoubleToString(HistoryDealGetDouble(ticket,DEAL_PRICE),8)+",\"profit\":"+DoubleToString(HistoryDealGetDouble(ticket,DEAL_PROFIT),2)+",\"commission\":"+DoubleToString(HistoryDealGetDouble(ticket,DEAL_COMMISSION),2)+",\"swap\":"+DoubleToString(HistoryDealGetDouble(ticket,DEAL_SWAP),2)+",\"fee\":"+DoubleToString(HistoryDealGetDouble(ticket,DEAL_FEE),2)+",\"balance_after\":"+DoubleToString(balanceAfter,2)+",\"comment\":\""+JsonEscape(comment)+"\"}";
}

void SyncHistory() {
   if(syncBusy || deviceToken=="") return; syncBusy=true;
   datetime now=TimeCurrent(); if(!HistorySelect(0,now)) { syncBusy=false; return; }
   int total=HistoryDealsTotal(), batch=MathMax(1,MathMin(200,DealsPerRequest)), sent=0;
   // Start from the oldest deal and advance only after a successful request.
   int start=0;
   if(lastTicket>0) {
      for(int i=total-1;i>=0;i--) { ulong t=HistoryDealGetTicket(i); if((long)t==lastTicket) { start=i+1; break; } }
      if(start==0 && total>0 && (long)HistoryDealGetTicket(total-1)==lastTicket) start=total;
   }
   if(start<total) {
      int end=MathMin(total,start+batch); string deals=""; long groupLast=lastTicket;
      // Work back from today's balance to the balance after the first deal in this batch.
      double running=AccountInfoDouble(ACCOUNT_BALANCE);
      for(int k=total-1;k>=start;k--) running-=BalanceEffect(HistoryDealGetTicket(k));
      for(int j=start;j<end;j++) { ulong ticket=HistoryDealGetTicket(j); if(ticket==0) continue; running+=BalanceEffect(ticket); if(deals!="") deals+=","; deals+=DealJson(ticket,running); groupLast=(long)ticket; }
      if(deals!="") {
         string body="{\"action\":\"sync\",\"login\":\""+(string)AccountInfoInteger(ACCOUNT_LOGIN)+"\",\"server\":\""+JsonEscape(AccountInfoString(ACCOUNT_SERVER))+"\",\"deals\":["+deals+"],\"snapshot\":{\"time\":"+(string)(long)TimeGMT()+",\"balance\":"+DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE),2)+",\"equity\":"+DoubleToString(AccountInfoDouble(ACCOUNT_EQUITY),2)+",\"margin\":"+DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN),2)+",\"free_margin\":"+DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN_FREE),2)+"}}";
         if(Post("sync",body,deviceToken)!="") { lastTicket=groupLast; sent=end-start; }
         else ForgetRejectedToken();
      }
   }
   if(deviceToken!="" && sent==0 && start>=total) {
      string body="{\"action\":\"sync\",\"login\":\""+(string)AccountInfoInteger(ACCOUNT_LOGIN)+"\",\"server\":\""+JsonEscape(AccountInfoString(ACCOUNT_SERVER))+"\",\"deals\":[],\"snapshot\":{\"time\":"+(string)(long)TimeGMT()+",\"balance\":"+DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE),2)+",\"equity\":"+DoubleToString(AccountInfoDouble(ACCOUNT_EQUITY),2)+",\"margin\":"+DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN),2)+",\"free_margin\":"+DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN_FREE),2)+"}}";
      if(Post("sync",body,deviceToken)=="") ForgetRejectedToken();
   }
   syncBusy=false;
}

int OnInit() {
   tokenFile="GhostDisciplineMT5_";
   deviceToken=""; string usedCode="";
   int f=FileOpen(tokenFile+(string)AccountInfoInteger(ACCOUNT_LOGIN)+".txt",FILE_READ|FILE_TXT|FILE_ANSI);
   if(f!=INVALID_HANDLE) { deviceToken=FileReadString(f); if(!FileIsEnding(f)) usedCode=FileReadString(f); FileClose(f); }
   // A code that has not been used here takes priority over the saved token.
   // If it is rejected, the saved token stays in use.
   if(StringLen(PairingCode)==12 && PairingCode!=usedCode) {
      string saved=deviceToken;
      if(!PairAccount()) deviceToken=saved;
   }
   if(deviceToken=="") { Print("Ghost Discipline: not paired. Paste a fresh pairing code into the EA inputs."); return INIT_FAILED; }
   EventSetTimer(MathMax(20,SyncIntervalSeconds)); SyncHistory(); return INIT_SUCCEEDED;
}
void OnDeinit(const int reason) { EventKillTimer(); }
void OnTimer() { SyncHistory(); }
void OnTradeTransaction(const MqlTradeTransaction &trans,const MqlTradeRequest &request,const MqlTradeResult &result) { /* Timer batches network work outside the trade callback. */ }
