# 시선의 미술관

중학교 미술 감상 수업용 독립 프로젝트. 세 작품에서 관찰 → 조형 관계와 효과 → 맥락과 판단 → 첫 비평 → 동료 비평 → 수정·유지 이유를 기록한다. 첫 작품은 질문과 예시, 둘째는 선택형 도움, 셋째는 스스로 정한 관점으로 진행한다. 교사가 직접 질문을 보내고 해당 수업 기록을 CSV로 확인할 수 있다.

## 실행

Node 22.13 이상에서 `npm start`. 주소는 http://127.0.0.1:4287 이다. 개인 관람은 public/index.html로도 가능하다. 수업은 서버 주소에서 개설한다. 교사 열쇠는 최초 실행 시 data/teacher-key에 생성된다. 교사 공간에 열쇠를 입력하고 수업 만들기를 누른 뒤 학생에게 수업 코드만 전달한다. 학생은 수업 연결 후 같은 브라우저에서 이어 쓸 수 있다. 한 기기를 여러 학생이 함께 쓸 때는 별도 브라우저 프로필을 사용한다.

교사는 교사 공간에서 수업 코드로 기록을 조회하고 피드백·공개 여부를 저장한다. 학생이 작품에 다시 들어오면 새 교사 질문이 마지막 단계에 표시된다. 수업 전체 CSV는 조회 시점의 자료를 내려받는다.

## 배포와 점검

공개 수업 서비스에는 HTTPS와 영구 저장공간이 있는 Node 호스트가 필요하다. HOST=0.0.0.0, PORT, DATA_DIR(영구 볼륨), TEACHER_KEY(서버 비밀)를 지정한다. GitHub Pages는 개인 관람용 정적 화면만 제공한다. data/는 커밋에서 제외한다. 학생 이름 입력란은 없다. 시험은 `node test.mjs`로 별도 임시 DB에서 실행한다.

기말 제출 조건: 12주차부터 실제 5개 날짜 이상의 개발 기록, 강제 푸시·커밋 합치기 금지, 작동하는 공개 주소, 저장소 최상단 CHECKLIST.md, 코드로 제작한 2–3분 과정 영상 및 30–60초 트레일러와 video/ 소스. 15주차 수업일 23:59까지 패들릿 글 한 개로 제출한다.

## 전시 자료

중학생용 첫 시안의 작품은 개발 단계에서 선정했다. 각 작품은 The Metropolitan Museum of Art 컬렉션 API의 isPublicDomain=true와 제공 이미지를 확인했다.

- [가쓰시카 호쿠사이, 가나가와 앞바다의 큰 파도](https://www.metmuseum.org/art/collection/search/45434)
- [빈센트 반 고흐, 요람을 흔드는 여인](https://www.metmuseum.org/art/collection/search/437984)
- [폴 세잔, 사과와 앵초 화분이 있는 정물](https://www.metmuseum.org/art/collection/search/435882)


도입용 빈 의자 사진: [Pexels 사진 116910](https://www.pexels.com/photo/116910/), Pexels License. 본문 서체: Pretendard v1.3.9, SIL Open Font License (public/fonts/LICENSE.txt). 종이 바탕은 이 프로젝트에서 생성했다.
