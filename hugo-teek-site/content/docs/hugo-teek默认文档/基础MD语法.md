---
categories:
    - 博客
coverImg: https://mu.baimu.live/
date: "2025-11-27T21:20:33+08:00"
description: "基础 Markdown 语法示例\U0001F60D"
draft: false
featured: true
tags:
    - hugo-teek
title: 基础MD语法
url: /hobby/jichumdyufa
weight: 1
---

## 标题语法

# 一级标题

```markdown
# 一级标题
```

## 二级标题

```markdown
## 二级标题
```

### 三级标题

```markdown
### 三级标题
```

#### 四级标题

```markdown
#### 四级标题
```

##### 五级标题

```markdown
##### 五级标题
```

###### 六级标题

```markdown
###### 六级标题
```

---

## 代码语法

### 行内代码

这是一段包含 `行内代码` 的文本。

```markdown
这是一段包含 `行内代码` 的文本。
```

### 代码块

```python
# Python 代码示例
def hello_world():
    print("Hello, World!")
    return True
```

````markdown
```python
# Python 代码示例
def hello_world():
    print("Hello, World!")
    return True
```
````

### 带行号的代码块

```javascript{1,3-5}
// JavaScript 代码示例
function greet(name) {
    console.log(`Hello, ${name}!`);
    return true;
}
```

````markdown
```javascript{1,3-5}
// JavaScript 代码示例
function greet(name) {
    console.log(`Hello, ${name}!`);
    return true;
}
```
````

---

## 图片语法

### 基础图片

![示例图片](https://mu.baimu.live/img/fj/)

```markdown
![示例图片](https://mu.baimu.live/img/fj/)
```

### 带标题的图片

![示例图片](https://mu.baimu.live/img/acg/ "这是图片标题")

```markdown
![示例图片](https://mu.baimu.live/img/acg/ "这是图片标题")
```

### 图片加链接

[![示例图片](https://mu.baimu.live/img/mn/)](https://wiki.xxdevops.cn/)

```markdown
[![示例图片](https://mu.baimu.live/img/mn/)](https://wiki.xxdevops.cn/)
```

---

## 视频语法

### 本地视频

<video src="/videos/demo.mp4" controls width="100%"></video>

```html
<video src="/videos/demo.mp4" controls width="100%"></video>
```

### 嵌入 Bilibili 视频

<iframe src="//player.bilibili.com/player.html?bvid=BV1xxxxxx" scrolling="no" border="0" frameborder="no" framespacing="0" allowfullscreen="true" width="100%" height="400"></iframe>

```html
<iframe src="//player.bilibili.com/player.html?bvid=BV1xxxxxx" 
        scrolling="no" border="0" frameborder="no" framespacing="0" 
        allowfullscreen="true" width="100%" height="400">
</iframe>
```

### 嵌入 YouTube 视频

<iframe width="100%" height="400" src="https://www.youtube.com/embed/xxxxxxxx" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>

```html
<iframe width="100%" height="400" src="https://www.youtube.com/embed/xxxxxxxx" 
        title="YouTube video player" frameborder="0" 
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
        allowfullscreen>
</iframe>
```

---

## 音频语法

### 本地音频

<audio src="/audio/demo.mp3" controls></audio>

```html
<audio src="/audio/demo.mp3" controls></audio>
```

### 多格式音频

<audio controls>
  <source src="/audio/demo.mp3" type="audio/mpeg">
  <source src="/audio/demo.ogg" type="audio/ogg">
  您的浏览器不支持音频播放。
</audio>

```html
<audio controls>
  <source src="/audio/demo.mp3" type="audio/mpeg">
  <source src="/audio/demo.ogg" type="audio/ogg">
  您的浏览器不支持音频播放。
</audio>
```

### 网络音频

<audio src="https://gl.baimu.live/music.mp3" controls preload="metadata"></audio>

```html
<audio src="https://gl.baimu.live/music.mp3" controls preload="metadata"></audio>
```

---

## 其他常用语法

### 粗体和斜体

**粗体文本**

```markdown
**粗体文本**
```

*斜体文本*

```markdown
*斜体文本*
```

***粗斜体文本***

```markdown
***粗斜体文本***
```

### 链接

[链接文本](https://wiki.xxdevops.cn/)

```markdown
[链接文本](https://wiki.xxdevops.cn/)
```

### 列表

#### 无序列表

- 项目一
- 项目二
- 项目三

```markdown
- 项目一
- 项目二
- 项目三
```

#### 有序列表

1. 第一步
2. 第二步
3. 第三步

```markdown
1. 第一步
2. 第二步
3. 第三步
```

### 分割线

---

```markdown
---
```
