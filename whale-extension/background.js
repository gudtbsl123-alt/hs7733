/* 주소창 옆 단추: 에듀플레이를 새 탭으로 연다. */
const HUB = 'https://gudtbsl123-alt.github.io/hs7733/';
chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: HUB }));
