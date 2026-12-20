# jptool 数据关系

## 1. 设计原则

数据关系围绕“某一天如何执行”组织，而不是围绕“收藏了多少地点”组织。

第一版需要保留来源和状态，因为地点从哪里来、目前是否确定，会直接影响三个人的决定。

## 2. 核心对象

### 2.1 Trip 旅行

代表一次完整旅行。

主要字段：

- id
- name
- start_date
- end_date
- default_currency
- share_code
- created_by

一个 Trip 包含多个成员、来源、地点、日程、任务、决定和费用。

### 2.2 Member 成员

代表旅行中的一个人。

主要字段：

- id
- trip_id
- display_name
- avatar_color
- role

第一版允许通过共享链接填写昵称，后续再接入账号体系。

### 2.3 SourceDocument 来源

代表一段攻略、网页、飞书页面、截图或聊天文字。

主要字段：

- id
- trip_id
- type
- title
- url
- raw_text
- captured_at

一个来源可以提取出多个地点草稿和行程安排。

### 2.4 Place 地点

代表一个真实可定位的地点，例如任天堂博物馆、宇治桥或某家餐厅。

主要字段：

- id
- trip_id
- name
- normalized_name
- address
- latitude
- longitude
- city
- area
- opening_hours_note
- external_map_url

一个 Place 可以来自多个 SourceDocument，也可以被多个 PlanItem 使用。

### 2.5 DayPlan 某天计划

代表旅行中的某一个日期。

主要字段：

- id
- trip_id
- date
- city
- lodging_note
- day_status
- notes

一个 DayPlan 按顺序包含多个 PlanItem。

### 2.6 PlanItem 行程安排

代表某一天中的一个安排。

主要字段：

- id
- day_plan_id
- place_id
- title
- start_time
- end_time
- duration_minutes
- position
- status
- priority
- source_id
- note

status 使用：

- candidate
- confirmed
- conditional
- backup
- skipped

PlanItem 是第一版最重要的对象。它把地点、日期、时间、状态和来源放在一起。

### 2.7 TravelSegment 移动段

代表两个行程安排之间的移动。

主要字段：

- id
- day_plan_id
- from_item_id
- to_item_id
- mode
- duration_minutes
- cost_note
- external_route_url
- confidence

第一版的 mode 可以使用 walk、train、bus、taxi、other。

### 2.8 Decision 共同决定

代表三个人需要共同确认的问题。

主要字段：

- id
- trip_id
- title
- related_plan_item_id
- status
- deadline
- resolved_option_id

### 2.9 DecisionOption 决定选项

代表一个决定中的候选方案。

主要字段：

- id
- decision_id
- label
- related_place_id
- related_plan_item_id
- is_backup

### 2.10 DecisionVote 成员意见

代表一个成员对一个决定选项的意见。

主要字段：

- id
- decision_option_id
- member_id
- vote
- note

第一版的 vote 可以使用 yes、no、maybe。

### 2.11 Task 任务

代表预约、购票、准备或确认工作。

主要字段：

- id
- trip_id
- related_plan_item_id
- title
- assignee_id
- due_at
- status
- url
- attachment_url
- note

### 2.12 Booking 预约

代表和某个行程安排相关的预约信息。

主要字段：

- id
- plan_item_id
- provider
- confirmation_code
- booked_at
- start_at
- status
- qr_image_url
- note

### 2.13 AlternativePlan 备用方案

代表一个安排无法执行时的替代选择。

主要字段：

- id
- related_plan_item_id
- alternative_plan_item_id
- trigger_type
- trigger_note
- priority

trigger_type 可以使用 weather、booking_failed、closed、fatigue、manual。

### 2.14 Expense 费用

代表一笔旅行费用。

主要字段：

- id
- trip_id
- title
- amount
- currency
- paid_by_member_id
- spent_at
- related_plan_item_id
- note

### 2.15 ExpenseParticipant 费用参与人

代表哪些成员承担这笔费用。

主要字段：

- id
- expense_id
- member_id
- share_amount

## 3. 关系图

```mermaid
erDiagram
    TRIP ||--o{ MEMBER : has
    TRIP ||--o{ SOURCE_DOCUMENT : contains
    TRIP ||--o{ PLACE : contains
    TRIP ||--o{ DAY_PLAN : contains
    TRIP ||--o{ DECISION : contains
    TRIP ||--o{ TASK : contains
    TRIP ||--o{ EXPENSE : contains

    SOURCE_DOCUMENT ||--o{ PLACE : produces
    DAY_PLAN ||--o{ PLAN_ITEM : contains
    PLACE ||--o{ PLAN_ITEM : used_by
    PLAN_ITEM ||--o{ TRAVEL_SEGMENT : starts_or_ends
    PLAN_ITEM ||--o{ TASK : requires
    PLAN_ITEM ||--o{ BOOKING : has
    PLAN_ITEM ||--o{ ALTERNATIVE_PLAN : has

    DECISION ||--o{ DECISION_OPTION : contains
    DECISION_OPTION ||--o{ DECISION_VOTE : receives
    MEMBER ||--o{ DECISION_VOTE : makes

    EXPENSE ||--o{ EXPENSE_PARTICIPANT : contains
    MEMBER ||--o{ EXPENSE_PARTICIPANT : pays
```

## 4. 第一版需要保持的约束

### 4.1 PlanItem 必须属于某个 DayPlan

否则地点只会停留在收藏列表，无法进入执行计划。

### 4.2 PlanItem 可以没有具体时间

候选地点可以先进入某一天，但稍后再补充时间。这样不会为了录入完整信息而阻塞讨论。

### 4.3 备用方案不能伪装成已确认安排

备用方案必须保留独立状态，避免当天页面出现两套都像正式安排的路线。

### 4.4 预约和任务要与 PlanItem 关联

这样删除或替换地点时，系统才能提示相关预约和负责人受到影响。

### 4.5 来源不能被丢弃

来源用于核对原文、查看上下文和追溯错误地点。没有来源，用户很难信任自动提取结果。

## 5. 推荐的模块接口

这些接口是模块之间的最小沟通面，页面不应该直接操作数据库细节。

```text
GuideIngestor.import(input) -> SourceDocument + PlaceDraft[]
PlaceResolver.resolve(placeDraft) -> PlaceCandidate
TripPlanner.addItem(dayPlanId, placeId, position) -> PlanItem
TripPlanner.moveItem(itemId, newPosition) -> DayPlan
ScheduleValidator.validate(dayPlanId) -> Conflict[]
ChangeImpact.calculate(changeCommand) -> ImpactReport
DecisionManager.resolve(decisionId, optionId) -> DecisionResult
ExpenseLedger.calculate(tripId) -> Settlement
```

第一版先使用手动输入和简单地图链接适配器。后续如果接入不同内容源或地图服务，可以更换适配器，不必修改页面和核心计划逻辑。
