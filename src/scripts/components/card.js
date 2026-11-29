const cardTemplate = document
  .querySelector("#card-template")
  .content.querySelector(".card");

const getTemplate = () => {
  return cardTemplate.cloneNode(true);
};

export const toggleLikeButton = (likeButton, likeCountElement, likes, userId) => {
  const isLiked = likes.some((user) => user._id === userId);
  likeButton.classList.toggle("card__like-button_is-active", isLiked);
  likeCountElement.textContent = likes.length;
};

export const deleteCard = (cardElement) => {
  cardElement.remove();
};

export const createCardElement = (
  data,
  userId,
  { onPreviewPicture, onLikeIcon, onDeleteCard }
) => {
  const cardElement = getTemplate();
  const likeButton = cardElement.querySelector(".card__like-button");
  const likeCountElement = cardElement.querySelector(".card__like-count");
  const deleteButton = cardElement.querySelector(".card__control-button_type_delete");
  const cardImage = cardElement.querySelector(".card__image");
  cardImage.src = data.link;
  cardImage.alt = data.name;
  cardElement.querySelector(".card__title").textContent = data.name;
  if (data.owner._id !== userId) {
    deleteButton.remove();
  } else if (onDeleteCard) {
    deleteButton.addEventListener("click", () => onDeleteCard(data._id, cardElement));
  }
  toggleLikeButton(likeButton, likeCountElement, data.likes, userId);
  if (onLikeIcon) {
    likeButton.addEventListener("click", () => {
      const isLiked = likeButton.classList.contains("card__like-button_is-active");
      onLikeIcon(data._id, isLiked, likeButton, likeCountElement);
    });
  }
  if (onPreviewPicture) {
    cardImage.addEventListener("click", () =>
      onPreviewPicture({ name: data.name, link: data.link })
    );
  }
  return cardElement;
};