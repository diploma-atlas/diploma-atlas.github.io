# Diploma Atlas · 졸업설계 담론 지도

[지도 열기](https://diploma-atlas.github.io/) · [작품 색인](https://diploma-atlas.github.io/?view=list) · [이용 안내](https://diploma-atlas.github.io/guide.html)

2021–2026년 다섯 기관의 건축 졸업설계 3,882편을 검색하고, 설명문에 나타나는 담론을 평면과 입체 지도, 시간 단면과 관계망으로 비교합니다.

## 자료 읽기

멘드리시오 건축학교, BauNetz Campus Masters, RIBA President’s Medals, 대한건축학회, 신영문화재단의 공개 기록에 기반합니다. 중복 기록 18건을 합쳤으며, 본문 판독이 가능한 3,880편 중 15개 주제와 연결된 3,688편을 표시합니다. 작품별 원문은 상세 화면에서 확인하세요.

기관별 선정 방식, 설명문 길이, 연도별 공개량에 차이가 있습니다. 분류는 설명문에 나타나는 어휘를 기준으로 하며, 유사성만으로 실제 영향 관계를 알 수 없습니다. 작품과 이미지는 각 권리자에게 귀속됩니다.

## 개발과 배포

GitHub Pages에서 main 브랜치의 docs 폴더를 그대로 배포합니다. 별도 의존성 설치 없이 정적 HTTP 서버로 docs를 열 수 있습니다. 예를 들어 Python 3 환경에서 다음 명령을 실행하세요.

    python -m http.server 8080 --bind 127.0.0.1 --directory docs

수정한 뒤 Node.js로 캐시 버전을 갱신하고 검사합니다.

    node check.mjs --update
    node check.mjs

공개 파일만 커밋하세요. 새 자산은 허용 목록과 서비스 워커에 함께 등록하고, 지도와 작품 검색, 화면 크기별 동작, 설치 후 오프라인 실행을 확인하세요. 외부 기관의 이미지는 인터넷 연결이 필요합니다.
