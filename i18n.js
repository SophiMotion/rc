/* Shared UI localisation. CAD identifiers, filenames and geometry are never translated. */
(() => {
  'use strict';
  const languages = ['en', 'zh-CN', 'ja', 'ko'];
  const dictionary = new Map();
  const add = (en, zh, ja, ko) => dictionary.set(en, [en, zh, ja, ko]);
  const rows = `
Hand-shaped E92 coupe study for the RC chassis. Preview only.|为遥控车底盘手工建模的 E92 双门跑车，仅供预览。|RCシャーシ向けに手作業で造形したE92クーペです。プレビュー専用です。|RC 섀시에 맞춰 직접 모델링한 E92 쿠페입니다. 미리보기 전용입니다.
E92 coupe study · Fixed wheel arches and four mounting holes|E92 双门跑车 · 轮拱与四个安装孔固定|E92クーペ · ホイールアーチと4つの取付穴は固定|E92 쿠페 · 휠 아치와 장착 구멍 4개 고정
Window outlines incomplete. Glass estimated from the roof and sill.|车窗轮廓不完整，已根据车顶和窗台估算。|窓の輪郭が不完全なため、屋根と窓下端から推定しました。|창문 윤곽이 불완전해 지붕과 창 하단을 기준으로 추정했습니다.
Scaled to the 209.4 mm chassis wheelbase.|已按底盘 209.4 mm 轴距缩放。|シャーシのホイールベース209.4 mmに合わせました。|섀시 휠베이스 209.4 mm에 맞게 조정했습니다.
Chassis fit estimated from the silhouette.|已按轮廓估算底盘适配尺寸。|輪郭からシャーシに合うサイズを推定しました。|윤곽에서 섀시에 맞는 크기를 추정했습니다.
Explode shell|分解车壳|シェルを分解|셸 분해
Assemble shell|组装车壳|シェルを組み立て|셸 조립
Build shell for printing|生成打印车壳|印刷用シェルを生成|출력용 셸 만들기
Closed outlines guide the printable parts. Unclear features use estimates. Minimum length 354 mm.|根据闭合轮廓生成打印件，模糊部分采用估算。最短 354 mm。|閉じた輪郭から印刷部品を生成し、不明な部分は推定します。最短354 mm。|닫힌 윤곽선을 따라 부품을 만들고 불분명한 부분은 추정합니다. 최소 길이 354 mm.
Side windows|侧窗|サイドウィンドウ|측면 창
Windshield|前挡风玻璃|フロントガラス|앞유리
Rear window|后窗|リアガラス|뒷유리
Headlights|前灯|ヘッドライト|전조등
Taillights|尾灯|テールライト|후미등
Upper grille|上格栅|上部グリル|상단 그릴
Lower grille|下格栅|下部グリル|하단 그릴
Traced|已识别|検出済み|감지됨
Estimated|估算|推定|추정
STEP ZIP|STEP 压缩包|STEP ZIP|STEP ZIP
STL ZIP|STL 压缩包|STL ZIP|STL ZIP
Smooth STEP includes the assembled shell and separate CAD parts. Allow a few minutes.|曲面 STEP 包含车壳总成和各独立零件，生成需要几分钟。|曲面 STEP はシェル全体と個別の CAD 部品を含みます。生成には数分かかります。|곡면 STEP에는 조립된 셸과 개별 CAD 부품이 포함됩니다. 생성에 몇 분 걸립니다.
Preparing STEP…|正在生成 STEP…|STEP を生成中…|STEP 생성 중…
Smooth STEP failed. Try a different profile or use the STL ZIP.|曲面 STEP 生成失败，请调整轮廓或下载 STL 压缩包。|曲面 STEP の生成に失敗しました。輪郭を調整するか STL ZIP をご利用ください。|곡면 STEP 생성에 실패했습니다. 윤곽선을 조정하거나 STL ZIP을 사용하세요.
Download shell STL ZIP|下载车壳 STL ZIP|シェル STL ZIP をダウンロード|셸 STL ZIP 다운로드
Building solid parts…|正在生成实体零件…|ソリッド部品を生成中…|솔리드 부품 생성 중…
Could not build this shell. Adjust the profile or dimensions.|无法生成车壳，请调整轮廓或尺寸。|シェルを生成できません。輪郭か寸法を調整してください。|셸을 생성할 수 없습니다. 윤곽이나 치수를 조정하세요.
Previous preview retained.|保留上次预览。|前のプレビューを保持しました。|이전 미리보기를 유지했습니다.
Prototype · Verify clearances and supports in your slicer.|原型 · 请在切片软件中检查间隙和支撑。|試作版 · スライサーで隙間とサポートを確認してください。|시제품 · 슬라이서에서 간격과 서포트를 확인하세요.
Solid shell preview|实体车壳预览|ソリッドシェルのプレビュー|솔리드 셸 미리보기
Two body halves, separate glass, lamp housings, lenses and open grilles. Check fit before gluing.|两段车身，独立车窗、灯壳、灯片和镂空格栅。粘接前请试装。|前後ボディと独立した窓、灯体、レンズ、開口グリル。接着前に仮組みしてください。|분할 차체와 별도 창문, 램프 하우징, 렌즈, 개방형 그릴. 접착 전에 가조립하세요.
Automatic details|自动细节|自動ディテール|자동 디테일
Trim, mirrors and lamp interiors are estimated from traced shapes.|根据轮廓估算饰条、后视镜和车灯内部结构。|輪郭からトリム、ミラー、ライト内部を推定します。|윤곽에서 트림, 미러, 램프 내부를 추정합니다.
Explore M3 Coupe study|查看 M3 双门跑车|M3クーペを見る|M3 쿠페 보기
M3 Coupe · Live preview|M3 双门跑车 · 实时预览|M3クーペ · ライブプレビュー|M3 쿠페 · 실시간 미리보기
Point the nose left or up in the top view. Draw closed outlines around lamps and windows.|俯视图中车头朝左或朝上。请画出车灯和车窗的闭合轮廓。|上面図は車の前を左か上に向け、ライトと窓を閉じた線で囲んでください。|평면도에서 앞부분을 왼쪽이나 위로 향하게 하고 조명과 창문을 닫힌 선으로 그리세요.
Local model applied. No clear lamp outlines found.|已应用本地模型。未检测到清晰的车灯轮廓。|ローカルモデルを適用しました。ライトの輪郭を検出できませんでした。|로컬 모델을 적용했습니다. 뚜렷한 조명 윤곽을 찾지 못했습니다.
Local model applied. Check the traced details.|已应用本地模型，请检查描摹细节。|ローカルモデルを適用しました。トレースした形を確認してください。|로컬 모델을 적용했습니다. 추적한 모양을 확인하세요.
Local AI · Body and lights|本地 AI · 车身与车灯|ローカル AI · 車体とライト|로컬 AI · 차체와 조명
Add sketches to estimate the body and lights.|添加草图来估算车身与车灯。|スケッチを追加すると車体とライトを推定します。|스케치를 추가하면 차체와 조명을 추정합니다.
Analyzing body contours and lights…|正在分析车身轮廓与车灯…|車体の輪郭とライトを解析中…|차체 윤곽과 조명 분석 중…
Local model applied. Check the estimated body and lights.|已应用本地模型，请检查车身与车灯。|ローカルモデルを適用しました。車体とライトを確認してください。|로컬 모델을 적용했습니다. 차체와 조명을 확인하세요.
Local model applied. No clear lamp outlines found. Using sample lights.|已应用本地模型。未检测到清晰的车灯轮廓，使用示例车灯。|ローカルモデルを適用しました。輪郭が不明瞭なためサンプルのライトを使用します。|로컬 모델을 적용했습니다. 조명 윤곽이 불분명해 예시 조명을 사용합니다.
Local AI · Cabin|本地 AI · 座舱|ローカル AI · キャビン|로컬 AI · 캐빈
Add a side sketch to estimate the cabin and windows.|添加侧视图来估算座舱和车窗。|側面図を追加するとキャビンと窓を推定します。|측면도를 추가하면 캐빈과 창문을 추정합니다.
Original outline tracing|原始轮廓描摹|元の輪郭をトレース|원본 윤곽 추적
Analyzing the side sketch…|正在分析侧视图…|側面図を解析中…|측면도 분석 중…
Local model applied. Check the estimated windows.|已应用本地模型，请检查车窗。|ローカルモデルを適用しました。窓の形状を確認してください。|로컬 모델을 적용했습니다. 창문을 확인하세요.
Local model unavailable. Using outline tracing.|本地模型不可用，使用轮廓描摹。|ローカルモデルが使えないため輪郭をトレースします。|로컬 모델을 사용할 수 없어 윤곽을 추적합니다.
Upload all views|上传四视图|4面図をアップロード|전체 도면 업로드
Drop 4 images or 1 combined sheet|拖入 4 张图片或 1 张合图|画像4枚または図面1枚をドロップ|이미지 4장 또는 통합 도면 1장
PNG, JPG, WebP · 12 MB per image|PNG、JPG、WebP · 每张 12 MB|PNG、JPG、WebP · 1枚 12 MBまで|PNG, JPG, WebP · 장당 12 MB
Check detected views|核对视图|検出した方向を確認|감지한 방향 확인
Check front and rear. Changing a view swaps the two labels.|请核对前后视图。更改视角会自动互换两个标签。|前後を確認してください。方向を変更するとラベルが入れ替わります。|앞뒤를 확인하세요. 방향을 변경하면 두 표시가 서로 바뀝니다.
Choose one image or four separate views.|请选择一张图片或四张独立视图。|画像1枚または各方向の画像4枚を選択してください。|이미지 한 장 또는 각 방향의 이미지 네 장을 선택하세요.
Could not read all four drawings. Check for blank or damaged files.|无法读取全部四张图。请检查是否有空白或损坏的文件。|4枚すべてを読み込めませんでした。空白または破損した画像がないか確認してください。|네 장을 모두 읽지 못했습니다. 비어 있거나 손상된 파일을 확인하세요.
Check the highlighted view or try a clearer drawing.|请核对高亮视图或换用更清晰的图。|強調された方向を確認するか、より鮮明な図をお試しください。|강조된 방향을 확인하거나 더 선명한 그림을 사용하세요.
Drop an image on a view or click to browse. Images stay on this device.|将图片拖到对应视图，或点击选择文件。图片仅在本机处理。|各ビューに画像をドロップするか、クリックして選択してください。画像は端末内で処理されます。|각 뷰에 이미지를 놓거나 클릭해서 선택하세요. 이미지는 이 기기에서만 처리됩니다.
Drop one sheet to auto-crop|拖入一张合图，自动裁剪|図面をドロップして自動切り抜き|도면 한 장을 놓으면 자동으로 잘라요
Drop one image at a time.|请每次拖入一张图片。|画像は1枚ずつドロップしてください。|이미지를 한 장씩 놓아 주세요.
PNG, JPG, WebP · 12 MB max|PNG、JPG、WebP · 最大 12 MB|PNG、JPG、WebP · 最大 12 MB|PNG, JPG, WebP · 최대 12 MB
Automatic cropping works best with space between drawings.|各视图之间留白可提高自动裁剪的准确度。|図と図の間に余白があると自動切り抜きがより正確になります。|도면 사이에 여백을 두면 자동 자르기가 더 정확해집니다.
Four drawings found. Check the labels, especially front and rear.|已识别四幅图。请核对标签，尤其是前视图和后视图。|4つの図を検出しました。特に前後のラベルを確認してください。|도면 4개를 찾았습니다. 특히 앞뒤 표시를 확인하세요.
Could not separate four drawings. Select each view and drag around it.|无法自动分离四幅图。请依次选择视角并拖动框选。|4つの図を分離できませんでした。各方向を選び、ドラッグして範囲を指定してください。|도면 4개를 분리하지 못했습니다. 각 방향을 선택하고 드래그해 영역을 지정하세요.
Select a view, then tap a drawing to swap labels or drag to redraw its crop.|选择视角后，点按图形互换标签，或拖动重新框选。|方向を選んでから、図をタップしてラベルを交換するか、ドラッグして範囲を変更します。|방향을 선택한 뒤 그림을 눌러 표시를 바꾸거나 드래그해 영역을 다시 지정하세요.
Upload combined views|上传四视图合图|4面図をアップロード|통합 도면 업로드
Combined views|四视图合图|4面図|통합 도면
Select a view, then drag over its drawing to replace the crop. Leave a small margin around each car.|选择视角，再拖动框选对应图形。请在车身四周留少量空白。|方向を選び、図をドラッグして範囲を指定します。車の周囲に少し余白を残してください。|방향을 선택한 뒤 그림 위를 드래그해 영역을 지정하세요. 차 주위에 여백을 조금 남겨 주세요.
Reset crops|重置选区|範囲をリセット|영역 초기화
Cancel|取消|キャンセル|취소
Use four views|应用四视图|4面図を適用|도면 4개 적용
Redraw the highlighted crop around one complete car on a light background.|请重新框选高亮区域，包含浅色背景上的一辆完整车辆。|明るい背景に車全体が1台入るように、選択範囲を描き直してください。|밝은 배경에 차 한 대가 온전히 들어가도록 강조된 영역을 다시 지정하세요.
Use a PNG, JPG or WebP up to 12 MB.|请选择不超过 12 MB 的 PNG、JPG 或 WebP 文件。|12 MB 以下の PNG、JPG、WebP を選択してください。|12 MB 이하의 PNG, JPG 또는 WebP 파일을 사용하세요.
Length extends the nose and tail. Wheel arches stay centered on the axles and all four post holes stay in place. Check adjusted dimensions in CAD before printing.|长度调整仅延伸车头和车尾。轮拱始终对准车轴，四个车身柱孔保持原位。打印前请在 CAD 中核对调整后的尺寸。|全長を伸ばすと前後の端が延びます。ホイールアーチは車軸に揃い、4 個のポスト穴は動きません。印刷前に CAD で寸法を確認してください。|길이를 늘리면 앞뒤 끝부분이 연장됩니다. 휠 아치는 차축에 맞춰지고 포스트 구멍 4개는 고정됩니다. 출력 전에 CAD에서 변경된 치수를 확인하세요.
Length extends the ends. Width moves the fenders outward. Height raises the upper body from 126 to 132 mm. Wheel arches and four post holes stay aligned. Check adjusted dimensions in CAD before printing.|长度调整延伸两端，宽度调整向外扩展翼子板，高度可从 126 增至 132 毫米。轮拱和四个柱孔保持对齐。打印前请在 CAD 中核对尺寸。|全長は前後に、全幅はフェンダーの外側に広がります。全高は 126～132 mm です。ホイールアーチと 4 個のポスト穴の位置は維持されます。印刷前に CAD で寸法を確認してください。|길이는 앞뒤로, 너비는 펜더 바깥쪽으로 늘어납니다. 높이는 126~132 mm입니다. 휠 아치와 포스트 구멍 4개의 정렬이 유지됩니다. 출력 전에 CAD에서 치수를 확인하세요.
Sketch views|草图视图|スケッチの向き|스케치 보기
Start with any view. Your sketches stay on this device.|可从任一视图开始。草图仅在本机处理。|どの向きからでも始められます。画像は端末内で処理されます。|어느 방향부터 시작해도 됩니다. 스케치는 이 기기에서만 처리됩니다.
Point the nose left or up in the top view. Mark lamps in red or yellow.|俯视图的车头朝左或朝上。用红色或黄色标记车灯。|上面図は車の前を左か上に向け、ライトは赤か黄色で描いてください。|평면도는 앞이 왼쪽이나 위쪽을 향하게 하세요. 조명은 빨간색이나 노란색으로 표시하세요.
Roofline editor|车顶轮廓编辑|ルーフラインの編集|루프 라인 편집
Remove side view|移除侧视图|側面図を削除|측면도 삭제
Reverse top view|调转俯视图|上面図を反転|평면도 뒤집기
Remove front view|移除前视图|正面図を削除|정면도 삭제
Remove rear view|移除后视图|背面図を削除|후면도 삭제
Remove top view|移除俯视图|上面図を削除|평면도 삭제
Use a clear outline on a light background. Keep the whole car in view.|请使用浅色背景和清晰轮廓，保留完整车身。|明るい背景に車全体の輪郭をはっきり描いてください。|밝은 배경에 자동차 전체의 윤곽을 선명하게 그려 주세요.
Sketch to 3D|草图转 3D|スケッチから3Dへ|스케치에서 3D로
Sketch design lab|草图设计室|スケッチ設計室|스케치 디자인 랩
Upload sketch|上传侧视草图|側面図を読み込む|측면 스케치 업로드
Side profile|侧面轮廓|側面の輪郭|측면 윤곽
Switch front end|切换车头方向|前後を切り替え|앞뒤 전환
Reset sample|恢复示例|見本に戻す|예시 복원
Draw over the blue line to edit the roof and hood. The wheels stay fixed.|沿蓝线绘制可修改车顶和引擎盖。车轮位置固定。|青い線をなぞってルーフとボンネットを調整します。車輪は固定です。|파란 선을 따라 지붕과 보닛을 수정하세요. 바퀴는 고정됩니다.
Try a clear dark outline on white paper, cropped to the car. PNG, JPG or WebP up to 12 MB.|请使用白纸上的深色轮廓，裁剪至车身。支持不超过 12 MB 的 PNG、JPG 或 WebP。|白紙に濃い線で描き、車の部分を切り抜いてください。PNG、JPG、WebP は 12 MB まで。|흰 종이에 진하게 그린 후 차만 잘라 주세요. PNG, JPG, WebP 최대 12 MB.
Sketch to 3D · Live preview|侧视草图 · 实时预览|側面図 · ライブプレビュー|측면 스케치 · 실시간 미리보기
Concept preview. Width and windows are estimated. The shape adapts to the wheels and posts. Print fit has not been verified.|概念预览。宽度和车窗为估算值，外形适应车轮和固定柱。尚未验证打印装配。|概念プレビュー。幅と窓は推定で、形状は車輪と支柱に合わせます。印刷後の適合は未検証です。|콘셉트 미리보기입니다. 폭과 창은 추정치이며 바퀴와 기둥에 맞게 조정됩니다. 출력 후 조립은 검증되지 않았습니다.
Use the individual STL files for printing. Some include extra reinforcement compared with the STEP models.|请使用单件 STL 文件打印。部分零件比 STEP 模型增加了局部加强结构。|印刷には各部品の STL ファイルをお使いください。一部の部品には STEP モデルにない補強が施されています。|출력할 때는 개별 STL 파일을 사용하세요. 일부 부품에는 STEP 모델에 없는 보강 구조가 추가되어 있습니다.
All seven standard shells have recessed fastener holes. See PRINT_FIRST.txt for each design.|七款标准车壳均设有紧固件沉孔。请查看各款的 PRINT_FIRST.txt。|全7種の標準ボディにねじ用の座ぐり穴があります。各モデルの PRINT_FIRST.txt をご覧ください。|기본 차체 7종 모두 나사 머리용 홈이 있습니다. 각 모델의 PRINT_FIRST.txt를 확인하세요.
Language|语言|言語|언어
Skip to content|跳至内容|コンテンツへ移動|본문으로 이동
Main navigation|主导航|メインナビゲーション|주 탐색
Model|模型|モデル|모델
Concepts|设计概念|コンセプト|콘셉트
Exterior files|外壳文件|外装ファイル|외장 파일
Files|文件|ファイル|파일
Download exterior|下载外壳|外装をダウンロード|외장 다운로드
Download STEP|下载 STEP|STEP をダウンロード|STEP 다운로드
Website appearance|网站外观|サイトの外観|웹사이트 테마
Light theme|浅色主题|ライトテーマ|밝은 테마
Dark theme|深色主题|ダークテーマ|어두운 테마
System theme|跟随系统|システム設定|시스템 테마
Light|浅色|ライト|밝게
Dark|深色|ダーク|어둡게
System|系统|システム|시스템
3D models|3D 模型|3D モデル|3D 모델
Small scale.|小巧比例。|小さなスケール。|작은 크기.
Sharp lines.|利落线条。|シャープなライン。|날렵한 라인.
attitude.|鲜明个性。|際立つ個性。|뚜렷한 개성.
character.|独特风格。|独自のスタイル。|독특한 스타일.
spirit.|竞速精神。|走りの精神。|레이싱 정신.
Body paint colors|车身颜色|ボディカラー|차체 색상
Selected body color|当前车身颜色|選択したボディカラー|선택한 차체 색상
Grey|灰色|グレー|회색
Klein blue|克莱因蓝|クラインブルー|클라인 블루
Green|绿色|グリーン|초록색
Red|红色|レッド|빨간색
Yellow|黄色|イエロー|노란색
Black|黑色|ブラック|검은색
Silver|银色|シルバー|은색
White|白色|ホワイト|흰색
Explore the model|查看模型|モデルを見る|모델 살펴보기
Parts & assembly|零件与装配|パーツと組み立て|부품 및 조립
Adjust dimensions|调整尺寸|寸法を調整|치수 조정
TRACK / BLUE FINISH|TRACK / 蓝色涂装|TRACK / ブルー仕上げ|TRACK / 파란색 마감
Preview mode|预览模式|プレビューモード|미리보기 모드
Full car|整车|車体全体|전체 차량
Shell only|仅外壳|外装のみ|외장만
Inside only|仅内部|内部のみ|내부만
Loading 3D model…|正在加载 3D 模型…|3D モデルを読み込み中…|3D 모델 불러오는 중…
Loading internal assembly…|正在加载内部总成…|内部アセンブリを読み込み中…|내부 조립체 불러오는 중…
Loading full car preview…|正在加载整车预览…|車体全体を読み込み中…|전체 차량 불러오는 중…
Loading shell preview…|正在加载外壳预览…|外装を読み込み中…|외장 불러오는 중…
Loading inside-only preview…|正在加载内部预览…|内部を読み込み中…|내부 불러오는 중…
Camera controls|视角控制|カメラ操作|카메라 제어
View|视角|表示|보기
Camera view|相机视角|カメラの視点|카메라 시점
Front|前视图|前面|정면
Rear|后视图|後面|후면
Side|侧视图|側面|측면
Top|俯视图|上面|윗면
Chassis|底盘|シャーシ|섀시
Reset view|重置视角|視点をリセット|시점 초기화
Hide bodywork|隐藏车身|ボディを非表示|차체 숨기기
Show bodywork|显示车身|ボディを表示|차체 표시
Exploded view animation|爆炸图动画|分解アニメーション|분해도 애니메이션
Explode|展开|分解|분해
Assemble|合拢|組み立て|조립
Pause|暂停|一時停止|일시정지
Exploded view|爆炸图|分解図|분해도
Exploded view progress|展开程度|分解の進行度|분해 진행도
Drag to orbit|拖动以旋转|ドラッグで回転|드래그하여 회전
Scroll to zoom|滚动以缩放|スクロールで拡大・縮小|스크롤하여 확대·축소
Drag to orbit · Scroll to zoom|拖动以旋转 · 滚动以缩放|ドラッグで回転 · スクロールで拡大・縮小|드래그하여 회전 · 스크롤하여 확대·축소
Bodywork hidden · Drag to inspect chassis|车身已隐藏 · 拖动查看底盘|ボディ非表示 · ドラッグしてシャーシを確認|차체 숨김 · 드래그하여 섀시 확인
Exterior + wheels separate · Chassis fixed|外壳与车轮分离 · 底盘固定|外装とホイールを分解 · シャーシ固定|외장과 바퀴 분리 · 섀시 고정
Shell + original internals separate|外壳与原装内部零件分离|外装と元の内部パーツを分解|외장과 기존 내부 부품 분리
Shell, lamps and separate inserts|外壳、灯具及独立嵌件|外装・ライト・独立インサート|외장, 조명 및 별도 삽입 부품
Inside only · Drag to inspect chassis|仅内部 · 拖动查看底盘|内部のみ · ドラッグしてシャーシを確認|내부만 · 드래그하여 섀시 확인
3D unavailable — showing CAD previews|3D 无法加载 — 显示 CAD 预览|3D を表示できません — CAD プレビューを表示|3D 사용 불가 — CAD 미리보기 표시
Use the buttons to explore each view|使用按钮切换视角|ボタンで各視点を確認|버튼으로 시점 전환
Appearance concepts|外观概念|外観コンセプト|외관 콘셉트
The original|原始设计|オリジナル|오리지널
The Track|Track 设计|Track の|Track의
The Rally|Rally 设计|Rally の|Rally의
The Retro GT|Retro GT 设计|Retro GT の|Retro GT의
A Formula|Formula 设计|Formula の|Formula의
direction.|设计方向。|デザインの方向性。|디자인 방향.
silhouette.|车身轮廓。|シルエット。|실루엣.
Open full-size board|打开完整展示图|フルサイズのボードを開く|전체 크기 보드 열기
Open full-size CAD board|打开完整 CAD 展示图|フルサイズの CAD ボードを開く|전체 크기 CAD 보드 열기
Open CAD board|打开 CAD 展示图|CAD ボードを開く|CAD 보드 열기
Separate windows, concealed glue seats|独立车窗，隐藏式粘接面|独立した窓と隠れた接着面|별도 창문과 숨겨진 접착면
Separate headlights, fitted inside|独立前灯，从内部安装|内側から取り付ける独立ヘッドライト|안쪽에서 장착하는 별도 전조등
Explore the refined original|查看优化的原始设计|改良したオリジナルを見る|개선된 오리지널 보기
Explore the fitted Track CAD|查看 Track 装配 CAD|Track の組み付け CAD を見る|Track 조립 CAD 보기
Explore the Formula CAD|查看 Formula CAD|Formula の CAD を見る|Formula CAD 보기
Explore the Rally CAD|查看 Rally CAD|Rally の CAD を見る|Rally CAD 보기
Explore the Retro GT CAD|查看 Retro GT CAD|Retro GT の CAD を見る|Retro GT CAD 보기
View approved styling reference|查看已确认的造型参考|承認済みの参考デザインを見る|승인된 스타일 참고 보기
Approved Rally styling study|已确认的 Rally 造型研究|承認済み Rally デザイン案|승인된 Rally 스타일 연구
Approved Retro GT styling study|已确认的 Retro GT 造型研究|承認済み Retro GT デザイン案|승인된 Retro GT 스타일 연구
Cybertruck inspired.|灵感源自 Cybertruck。|Cybertruck から着想。|Cybertruck에서 영감을 받은 디자인.
Built around your chassis|围绕您的底盘设计|シャーシに合わせた設計|섀시에 맞춘 설계
Explore the Cybertruck-inspired model|查看 Cybertruck 风格模型|Cybertruck 風モデルを見る|Cybertruck 스타일 모델 보기
Exterior parts.|外壳零件。|外装パーツ。|외장 부품.
Ready for your mounting design.|为您的安装方案做好准备。|取り付け設計に対応。|장착 설계를 위한 준비.
EXTERIOR ONLY|仅外壳|外装のみ|외장 전용
Exterior design|外壳设计|外装デザイン|외장 디자인
Download exterior files|下载外壳文件|外装ファイルをダウンロード|외장 파일 다운로드
All designs|所有设计|すべてのデザイン|모든 디자인
Exterior print pieces|外壳打印零件|外装の印刷パーツ|외장 출력 부품
Largest part span|最大零件跨度|最大パーツ寸法|가장 큰 부품 길이
Shell and lamp pieces|外壳与灯具零件|外装とライトのパーツ|외장 및 조명 부품
Exterior part sizes and files|外壳零件尺寸与文件|外装パーツの寸法とファイル|외장 부품 치수 및 파일
Part|零件|パーツ|부품
Mounting left to you.|安装方案由您设计。|取り付け方法は自由に設計。|장착 방법은 직접 설계하세요.
Take the|继续探索|さらに|디자인을
design further.|设计可能。|デザインを発展。|발전시켜 보세요.
SIX SOPHIRC DESIGNS|六款 SOPHIRC 设计|6 種の SOPHIRC デザイン|SOPHIRC 디자인 6종
All exterior-only kits|全部外壳套件|すべての外装キット|모든 외장 키트
Supplied CAD and color-only finish|原始 CAD 与仅改色版本|元の CAD と色のみ変更した仕上げ|제공된 CAD 및 색상만 변경한 마감
Original supplied assembly|原始总成|元のアセンブリ|기존 제공 조립체
Your original STEP, unchanged.|原始 STEP，未经修改。|元の STEP を変更せず収録。|원본 STEP, 변경 없음.
Original with SophiRC finish|SophiRC 配色的原始设计|SophiRC 仕上げのオリジナル|SophiRC 마감 오리지널
Color-only finish; original geometry and positions.|仅更改颜色，保留原始几何与位置。|色のみ変更。形状と位置は元のまま。|색상만 변경. 형상과 위치는 원본 유지.
Original concept board|原始概念展示图|オリジナルのコンセプトボード|오리지널 콘셉트 보드
Three views of the original geometry.|原始几何的三视图。|元の形状の三面図。|원본 형상의 3면도.
Source verification|源文件验证|ソース検証|원본 검증
Original file hash and baseline checks.|原始文件哈希与基准检查。|元ファイルのハッシュと基準検査。|원본 파일 해시 및 기준 검사.
Exterior panels and visible lamps · mounts omitted|外壳面板与可见灯具 · 不含安装件|外装パネルとライト · マウントなし|외장 패널과 조명 · 마운트 제외
Exterior-only STEP + STL files|外壳 STEP + STL 文件|外装専用 STEP + STL ファイル|외장 전용 STEP + STL 파일
Individual STEP parts|独立 STEP 零件|個別 STEP パーツ|개별 STEP 부품
Modular print kit|模块化打印套件|モジュール式印刷キット|모듈식 출력 키트
Assembly instructions|装配说明|組み立て説明書|조립 설명서
CAD verification|CAD 验证|CAD 検証|CAD 검증
Two body sections and separate inserts|两段车身与独立嵌件|2 分割ボディと独立インサート|2분할 차체 및 별도 삽입 부품
Cybertruck-inspired exterior STEP + STL|Cybertruck 风格外壳 STEP + STL|Cybertruck 風外装 STEP + STL|Cybertruck 스타일 외장 STEP + STL
Illustrated assembly guidebook|图解装配手册|図解組み立てガイド|그림 조립 가이드
Open Track design lab — adjust length, width and height|打开 Track 设计工具 — 调整长宽高|Track 設計ツールを開く — 長さ・幅・高さを調整|Track 설계 도구 열기 — 길이·너비·높이 조정
Where the project stands|项目当前状态|プロジェクトの現状|프로젝트 현황
Wheelbase|轴距|ホイールベース|축간거리
Printed exterior parts|外壳打印零件|外装の印刷パーツ|외장 출력 부품
Original exterior components|原始外壳零件|元の外装部品|기존 외장 부품
Original components|原始零件|元の部品|기존 부품
Chassis & mounts|底盘与安装件|シャーシとマウント|섀시 및 마운트
Omitted|不包含|含まれません|제외됨
Preserved components|保留零件|保持した部品|유지된 부품
CAD format|CAD 格式|CAD 形式|CAD 형식
Modular PLA prototype|模块化 PLA 原型|モジュール式 PLA 試作|모듈식 PLA 시제품
Physical fit tests required|需要实物装配测试|実物での適合確認が必要|실물 장착 테스트 필요
Original geometry · Refined finish|原始几何 · 优化配色|元の形状 · 改良した仕上げ|원본 형상 · 개선된 마감
Exterior-only CAD · Mounting left to you|仅外壳 CAD · 自行设计安装方案|外装専用 CAD · 取り付けは自由設計|외장 전용 CAD · 장착은 직접 설계
Appearance Concepts|外观概念|外観コンセプト|외관 콘셉트
Assembly|装配|組み立て|조립
Design Files|设计文件|設計ファイル|설계 파일
← Back to car|← 返回车辆|← 車両へ戻る|← 차량으로 돌아가기
Live proportions · prototype|实时比例 · 原型|リアルタイム寸法 · 試作|실시간 비율 · 시제품
Adjust the exterior in millimetres. The chassis and wheels stay fixed.|以毫米调整外壳尺寸。底盘与车轮保持固定。|外装をミリ単位で調整します。シャーシとホイールは固定です。|외장 치수를 밀리미터 단위로 조정합니다. 섀시와 바퀴는 고정됩니다.
Design|设计|デザイン|디자인
Reset dimensions|重置尺寸|寸法をリセット|치수 초기화
Preview|预览|プレビュー|미리보기
Loading current model…|正在加载当前模型…|現在のモデルを読み込み中…|현재 모델 불러오는 중…
Live preview only.|仅实时预览。|リアルタイムプレビューのみ。|실시간 미리보기 전용.
Download base design|下载基础设计|基本デザインをダウンロード|기본 디자인 다운로드
Load STEP size: 411 x 206 x 129 mm|载入 STEP 尺寸：411 x 206 x 129 mm|STEP 寸法を読み込む：411 x 206 x 129 mm|STEP 치수 불러오기: 411 x 206 x 129 mm
Download adjusted STEP - 411 x 206 x 129 mm|下载调整后的 STEP - 411 x 206 x 129 mm|調整済み STEP をダウンロード - 411 x 206 x 129 mm|조정된 STEP 다운로드 - 411 x 206 x 129 mm
Live dimension preview|实时尺寸预览|リアルタイム寸法プレビュー|실시간 치수 미리보기
Loading dimensions…|正在加载尺寸…|寸法を読み込み中…|치수 불러오는 중…
Length × width × height · exterior only|长 × 宽 × 高 · 仅外壳|長さ × 幅 × 高さ · 外装のみ|길이 × 너비 × 높이 · 외장만
Length|长度|長さ|길이
Width|宽度|幅|너비
Height|高度|高さ|높이
Updating proportions…|正在更新比例…|寸法比を更新中…|비율 업데이트 중…
This size has a matching CAD STEP export.|此尺寸有匹配的 CAD STEP 导出文件。|この寸法に対応する CAD STEP ファイルがあります。|이 치수에 맞는 CAD STEP 파일이 있습니다.
Adjusted STEP available for 411 x 206 x 129 mm only. Other sizes are live previews.|仅 411 x 206 x 129 mm 可下载调整后的 STEP。其他尺寸仅供实时预览。|調整済み STEP は 411 x 206 x 129 mm のみです。他の寸法はプレビュー専用です。|조정된 STEP은 411 x 206 x 129 mm만 제공됩니다. 다른 치수는 미리보기 전용입니다.
Downloads use base dimensions.|下载文件使用基础尺寸。|ダウンロードは基本寸法です。|다운로드 파일은 기본 치수를 사용합니다.
Preview ready - wheel-opening position/profile and four post holes preserved|预览就绪 - 轮拱位置、轮廓及四个柱孔均已保留|プレビュー完了 - ホイール開口の位置・輪郭と 4 つのポスト穴を保持|미리보기 준비 완료 - 휠 개구부 위치·형상 및 포스트 구멍 4개 유지
Preview ready - chassis unchanged - downloads use base dimensions|预览就绪 - 底盘不变 - 下载文件使用基础尺寸|プレビュー完了 - シャーシ変更なし - ダウンロードは基本寸法|미리보기 준비 완료 - 섀시 변경 없음 - 다운로드는 기본 치수
The preview could not load. Reload to retry.|预览加载失败，请刷新重试。|プレビューを読み込めません。再読み込みしてください。|미리보기를 불러오지 못했습니다. 새로고침하세요.
The exterior file list could not load. Reload the page or use the ZIP download.|外壳文件列表加载失败。请刷新页面或下载 ZIP。|外装ファイル一覧を読み込めません。再読み込みするか ZIP をダウンロードしてください。|외장 파일 목록을 불러오지 못했습니다. 새로고침하거나 ZIP을 다운로드하세요.
`;
  rows.trim().split('\n').forEach(row => add(...row.split('|')));
  // Longer copy is kept separately so it can be reviewed without touching viewer code.
  window.SophiRCTranslations?.forEach(row => add(...row));
  let lang = 'en';
  try { const saved = localStorage.getItem('sophirc-language'); if (languages.includes(saved)) lang = saved; } catch {}
  const textRecords = new WeakMap(), attrRecords = new WeakMap();
  const translate = source => {
    const index = languages.indexOf(lang);
    if (!index) return source;
    const key = source.trim();
    let value = dictionary.get(key)?.[index];
    if (!value) {
      const patterns = [
        [/^Paint (.+)$/, m => [null, `涂装：${translate(m[1])}`, `塗装：${translate(m[1])}`, `색상: ${translate(m[1])}`][index]],
        [/^(.+) design lab$/, m => [null, `${m[1]} 设计工具`, `${m[1]} 設計ツール`, `${m[1]} 설계 도구`][index]],
        [/^(Length|Width|Height) in millimetres$/, m => [null, `${translate(m[1])}（毫米）`, `${translate(m[1])}（ミリ）`, `${translate(m[1])}(밀리미터)`][index]],
        [/^(Length|Width|Height) slider$/, m => [null, `${translate(m[1])}滑块`, `${translate(m[1])}スライダー`, `${translate(m[1])} 슬라이더`][index]],
        [/^Download (.+) exterior-only files$/, m => [null, `下载 ${m[1]} 外壳文件`, `${m[1]} 外装ファイルをダウンロード`, `${m[1]} 외장 파일 다운로드`][index]],
        [/^(.+) live exterior dimension preview$/, m => [null, `${m[1]} 外壳实时尺寸预览`, `${m[1]} 外装寸法プレビュー`, `${m[1]} 외장 실시간 치수 미리보기`][index]],
        [/^SophiRC — (.+)$/, m => `SophiRC — ${translate(m[1])}`],
        [/^(.+) CAD model$/, m => [null, `${m[1]} CAD 模型`, `${m[1]} CAD モデル`, `${m[1]} CAD 모델`][index]],
      ];
      for (const [pattern, render] of patterns) { const match = key.match(pattern); if (match) { value = render(match); break; } }
    }
    return value ? source.replace(key, value) : source;
  };
  const ignored = 'script,style,svg,code,pre,[data-no-translate],.language-control';
  function updateText(node) {
    if (!node.nodeValue.trim() || node.parentElement?.closest(ignored)) return;
    let record = textRecords.get(node);
    if (!record || node.nodeValue !== record.rendered) record = {source: node.nodeValue};
    record.rendered = translate(record.source);
    if (node.nodeValue !== record.rendered) node.nodeValue = record.rendered;
    textRecords.set(node, record);
  }
  function updateAttributes(element) {
    if (element.closest(ignored)) return;
    const records = attrRecords.get(element) || {};
    for (const name of ['aria-label', 'title', 'alt', 'placeholder']) {
      if (!element.hasAttribute(name)) continue;
      const current = element.getAttribute(name);
      let record = records[name];
      if (!record || current !== record.rendered) record = {source: current};
      record.rendered = translate(record.source);
      if (current !== record.rendered) element.setAttribute(name, record.rendered);
      records[name] = record;
    }
    attrRecords.set(element, records);
  }
  let observer, scheduled = false;
  const dirty = new Set();
  function refresh(full = true) {
    scheduled = false;
    observer?.disconnect();
    const roots = full ? [document.documentElement] : [...dirty];
    dirty.clear();
    for (const root of roots) {
      if (!root.isConnected) continue;
      if (root.nodeType === Node.TEXT_NODE) { updateText(root); continue; }
      if (root.nodeType !== Node.ELEMENT_NODE || root.closest(ignored)) continue;
      updateAttributes(root);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) updateText(walker.currentNode);
      root.querySelectorAll('[aria-label],[title],[alt],[placeholder]').forEach(updateAttributes);
    }
    document.documentElement.lang = lang;
    document.querySelectorAll('#site-language').forEach(el => { el.value = lang; el.setAttribute('aria-label', translate('Language')); });
    observer.observe(document.documentElement, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['aria-label','title','alt','placeholder']});
  }
  function init() {
    const control = document.createElement('label');
    control.className = 'language-control';
    control.innerHTML = '<span aria-hidden="true">◎</span><select id="site-language" aria-label="Language"><option value="en" lang="en">English</option><option value="zh-CN" lang="zh-CN">中文</option><option value="ja" lang="ja">日本語</option><option value="ko" lang="ko">한국어</option></select>';
    const header = document.querySelector('.site-header');
    if (header) header.insertBefore(control, header.querySelector('.theme-control'));
    else document.querySelector('aside').prepend(control);
    control.querySelector('select').addEventListener('change', event => {
      lang = event.target.value;
      try { localStorage.setItem('sophirc-language', lang); } catch {}
      refresh();
    });
    observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList') mutation.addedNodes.forEach(node => dirty.add(node));
        else dirty.add(mutation.target);
      }
      if (!scheduled && dirty.size) { scheduled = true; requestAnimationFrame(() => refresh(false)); }
    });
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true}); else init();
})();
