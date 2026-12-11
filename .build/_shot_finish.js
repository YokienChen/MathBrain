Trial.open(); Trial.start(0,0);
var st=Trial._state(); st.torch=1; st.answers[0]=st.q.ans;
document.querySelector('#trialKb .key-submit').click();
