FROM mcr.microsoft.com/dotnet/sdk:10.0
ARG USER_UID=1000
RUN apt update && apt install -y sudo ssh
RUN useradd --non-unique --uid ${USER_UID} -m dotnet
RUN adduser dotnet sudo
RUN echo '%sudo ALL=(ALL) NOPASSWD:ALL' >> /etc/sudoers
USER dotnet
